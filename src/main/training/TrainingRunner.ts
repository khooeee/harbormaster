import { createWriteStream } from 'node:fs';
import { datasetSlug } from '../../shared/datasetSlug';
import { trainerArgs } from '../../shared/trainerArgs';
import { trainingSteps } from '../../shared/trainingSteps';
import type { Training, TrainingStatus } from '../../shared/training';
import type { TrainingRequest } from '../../shared/trainingRequest';
import { readTailText } from '../harbor/textFile';
import { spawnMlx, type MlxProcess } from './spawnMlx';
import { trainingProblem } from './trainingProblem';
import type { TrainingStore } from './TrainingStore';
import { writeTrainingData } from './writeTrainingData';

const NOTIFY_EVERY_MS = 500;
const OUT_OF_MEMORY = 'Training ran out of memory. Try a smaller base model, or lower the longest example under Advanced.';

/** Runs one training at a time and records how it ends. */
export class TrainingRunner {
  private active: { id: string; process: MlxProcess | null; stopRequested: boolean } | null = null;
  private notifyTimer: NodeJS.Timeout | null = null;

  constructor(
    private store: TrainingStore,
    private onChanged: () => void,
  ) {}

  isRunning(): boolean {
    return this.active != null;
  }

  /** A training saved as running was cut short if this process is not running it. */
  current<T extends Training>(training: T): T {
    return training.status === 'running' && training.id !== this.active?.id ? { ...training, status: 'stopped' } : training;
  }

  async start(request: TrainingRequest): Promise<Training> {
    if (this.active) throw new Error('Another training is running. Stop it or wait for it to finish.');
    const id = datasetSlug(request.name.trim().replaceAll('@', '-'));
    const active = { id, process: null as MlxProcess | null, stopRequested: false };
    this.active = active;
    let created = false;
    try {
      const problem = await trainingProblem();
      if (problem) throw new Error(problem);
      if (await this.store.exists(id)) throw new Error(`A training named ${id} already exists.`);
      created = true;
      const data = await writeTrainingData(this.store.dataDir(id), request.jobPaths, request.maxTokens);
      const training: Training = {
        id,
        baseModel: request.baseModel.trim(),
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
      active.process = await this.launch(training, request.maxTokens, active);
      // Stopped while the examples were being written.
      if (active.stopRequested) active.process.stop();
      this.onChanged();
      return training;
    } catch (error) {
      this.active = null;
      if (created) await this.store.remove(id);
      throw error;
    }
  }

  stop(id: string): void {
    if (this.active?.id !== id) return;
    this.active.stopRequested = true;
    this.active.process?.stop();
  }

  shutdown(): void {
    if (this.active) this.stop(this.active.id);
  }

  private async launch(training: Training, maxTokens: number, active: { stopRequested: boolean }): Promise<MlxProcess> {
    const log = createWriteStream(this.store.logPath(training.id));
    return spawnMlx({
      tool: 'mlx_lm.lora',
      args: trainerArgs({
        baseModel: training.baseModel,
        dataDir: this.store.dataDir(training.id),
        adapterDir: this.store.adapterDir(training.id),
        steps: training.steps,
        maxTokens,
      }),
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
    const outOfMemory = (await readTailText(this.store.logPath(training.id), 4_000))?.includes('Insufficient Memory');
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
