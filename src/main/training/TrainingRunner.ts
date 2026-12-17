import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createWriteStream } from 'node:fs';
import { datasetSlug } from '../../shared/datasetSlug';
import { trainerArgs } from '../../shared/trainerArgs';
import { trainingSteps } from '../../shared/trainingSteps';
import type { Training, TrainingStatus } from '../../shared/training';
import type { TrainingRequest } from '../../shared/trainingRequest';
import { readTailText } from '../harbor/textFile';
import { spawnTool, type ToolProcess } from './spawnTool';
import { localDevice } from './localDevice';
import type { RemoteJobs } from './RemoteJobs';
import { checkHost, ssh } from './ssh';
import script from './worker/train.py?raw';
import type { TrainingStore } from './TrainingStore';
import { prepareRlvr, removeArchives, trainingId } from './startRlvr';
import { writeTrainingData } from './writeTrainingData';

const NOTIFY_EVERY_MS = 500;
const OUT_OF_MEMORY = 'Training ran out of memory. Try a smaller base model, or lower the longest example under Advanced.';

/** Runs one training at a time and records how it ends. */
export class TrainingRunner {
  private active: { id: string; process: ToolProcess | null; stopRequested: boolean } | null = null;
  private notifyTimer: NodeJS.Timeout | null = null;

  constructor(
    private store: TrainingStore,
    readonly remote: RemoteJobs,
    private onChanged: () => void,
  ) {}

  isRunning(): boolean {
    return this.active != null;
  }

  /** A training saved as running was cut short if this process is not running it. */
  current<T extends Training>(training: T): T {
    if (training.remote) return training;
    return training.status === 'running' && training.id !== this.active?.id ? { ...training, status: 'stopped' } : training;
  }

  async start(request: TrainingRequest): Promise<Training> {
    if (request.method === 'rlvr') return this.startRlvr(request);
    if (this.active) throw new Error('Another training is running. Stop it or wait for it to finish.');
    const id = datasetSlug(request.name.trim().replaceAll('@', '-'));
    const active = { id, process: null as ToolProcess | null, stopRequested: false };
    this.active = active;
    let created = false;
    try {
      const host = request.host;
      if (host) {
        await this.remote.requireHost(host);
        await checkHost(host);
      }
      const { device, problem } = host ? { device: 'cuda' as const, problem: null } : await localDevice();
      if (problem || !device) throw new Error(problem ?? 'No training device.');
      if (!request.baseModel.trim() || !Number.isSafeInteger(request.passes) || request.passes < 1 ||
          !Number.isSafeInteger(request.maxTokens) || request.maxTokens < 1) throw new Error('Invalid training options.');
      if ((await this.store.list()).some((item) => item.remote && item.status === 'running')) {
        throw new Error('A remote training is still active.');
      }
      if (await this.store.exists(id)) throw new Error(`A training named ${id} already exists.`);
      created = true;
      const data = await writeTrainingData(this.store.dataDir(id), request.jobPaths, request.maxTokens);
      const training: Training = {
        id,
        baseModel: request.baseModel.trim(),
        device,
        remote: host ? { host, key: randomUUID().replaceAll('-', '') } : undefined,
        datasets: request.datasets,
        attempts: data.attempts,
        examples: data.examples,
        heldBackTasks: data.heldBackTasks,
        steps: trainingSteps(data.trainExamples, request.passes),
        status: 'running',
        createdAt: new Date().toISOString(),
        finishedAt: null,
        error: null,
      };
      await this.store.write(training);
      const args = trainerArgs(training.baseModel, request.maxTokens, training.steps);
      if (training.remote) {
        await this.remote.launch(training, args);
        this.active = null;
      } else {
        active.process = await this.launch(training, args, active);
        if (active.stopRequested) active.process.stop();
      }
      this.onChanged();
      return training;
    } catch (error) {
      this.active = null;
      if (created) await this.store.remove(id);
      throw error;
    }
  }

  private async startRlvr(request: TrainingRequest): Promise<Training> {
    if (this.active) throw new Error('Another training is running. Stop it or wait for it to finish.');
    const id = trainingId(request.name);
    const active = { id, process: null as ToolProcess | null, stopRequested: false };
    this.active = active;
    let created = false;
    try {
      const host = request.host;
      if (host) {
        await this.remote.requireHost(host);
        await checkHost(host);
      }
      const { device, problem } = host ? { device: 'cuda' as const, problem: null } : await localDevice();
      if (problem || !device) throw new Error(problem ?? 'No training device.');
      if ((await this.store.list()).some((item) => item.remote && item.status === 'running')) {
        throw new Error('A remote training is still active.');
      }
      if (await this.store.exists(id)) throw new Error(`A training named ${id} already exists.`);
      created = true;
      const prepared = await prepareRlvr(this.store, request, device, id);
      const training: Training = {
        ...prepared.training,
        remote: host ? { host, key: randomUUID().replaceAll('-', '') } : undefined,
      };
      await this.store.write(training);
      if (training.remote) {
        try {
          await this.remote.launchRlvr(training, {
            scripts: prepared.scripts, score: prepared.score, config: prepared.config,
            dataset: prepared.datasetArchive, adapter: prepared.adapterArchive,
          });
        } finally {
          await removeArchives(prepared);
        }
        this.active = null;
      } else {
        active.process = await this.launch(training, [], active, { name: prepared.entry, source: prepared.source });
        if (active.stopRequested) active.process.stop();
      }
      this.onChanged();
      return training;
    } catch (error) {
      this.active = null;
      if (created) await this.store.remove(id);
      throw error;
    }
  }

  async stop(id: string): Promise<void> {
    if (this.active?.id !== id) {
      const training = await this.store.read(id);
      if (training?.remote && training.status === 'running') {
        await this.remote.requireHost(training.remote.host);
        await ssh(training.remote, 'stop');
      }
      return;
    }
    this.active.stopRequested = true;
    this.active.process?.stop();
  }

  shutdown(): void {
    if (this.active) void this.stop(this.active.id);
  }

  private async launch(
    training: Training,
    args: string[],
    active: { stopRequested: boolean },
    entry: { name: string; source: string } = { name: 'train.py', source: script },
  ): Promise<ToolProcess> {
    await writeFile(path.join(this.store.dir(training.id), entry.name), entry.source, { mode: 0o600 });
    const log = createWriteStream(this.store.logPath(training.id));
    return spawnTool({
      args: ['run', '--no-project', '--script', entry.name, ...args],
      cwd: this.store.dir(training.id),
      onOutput: (chunk) => {
        log.write(chunk);
        this.notifySoon();
      },
      onExit: (code, error) => {
        const status: TrainingStatus = active.stopRequested ? 'stopped' : code === 0 ? 'finished' : 'error';
        log.end(() => void this.finish(training, status, error ?? `The trainer stopped with exit code ${code ?? 'unknown'}. The log says why.`));
      },
    });
  }

  private async finish(training: Training, status: TrainingStatus, problem: string): Promise<void> {
    const outOfMemory = /Insufficient Memory|out of memory/i.test(await readTailText(this.store.logPath(training.id), 4_000) ?? '');
    if (status === 'finished' && !(await this.store.hasModel(training.id))) {
      status = 'error';
      problem = 'The trainer did not save an adapter. See the log.';
    }
    const error = status === 'error' ? (outOfMemory ? OUT_OF_MEMORY : problem) : null;
    await this.store.write({ ...training, status, finishedAt: new Date().toISOString(), error }).catch((cause: unknown) => console.warn('[training] Could not save the result:', cause));
    this.active = null;
    this.onChanged();
  }

  private notifySoon(): void {
    this.notifyTimer ??= setTimeout(() => {
      this.notifyTimer = null;
      this.onChanged();
    }, NOTIFY_EVERY_MS);
  }
}
