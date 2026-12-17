import { appendFile, mkdtemp, readFile, rename, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import type { Training, TrainingDetail } from '../../shared/training';
import type { RemoteJob } from '../../shared/trainingTarget';
import type { SettingsStore } from '../settings';
import type { RlvrConfig } from '../../shared/rlvr';
import { checkHost, ssh, upload, uploadRlvr } from './ssh';
import type { TrainingStore } from './TrainingStore';

const REFRESH_MS = 3_000;

/** Remote training lives independently of the app. The local log length is the resume position. */
export class RemoteJobs {
  private watching = new Set<string>();
  private errors = new Map<string, string>();

  constructor(
    private store: TrainingStore,
    private settings: SettingsStore,
    private onChanged: () => void,
  ) {}

  async requireHost(host: string): Promise<void> {
    if (!(await this.settings.get()).remoteMachines.includes(host)) {
      throw new Error(`Add ${host} in Remote machines to connect.`);
    }
  }

  check(host: string): Promise<string> {
    return checkHost(host);
  }

  async saved(host: string): Promise<boolean> {
    return (await this.settings.get()).remoteMachines.includes(host);
  }

  /** A removed machine keeps its files. A saved machine is deleted there too. */
  async remove(job: RemoteJob): Promise<void> {
    if (await this.saved(job.host)) await ssh(job, 'delete');
  }

  async launch(training: Training, args: string[]): Promise<void> {
    const job = training.remote!;
    this.watching.add(job.key);
    try {
      await ssh(job, 'start', { input: upload(this.store.dataDir(training.id), args) });
    } catch (error) {
      // The connection may have dropped after the worker started. Keep its key and reconcile.
      const message = (error as Error).message;
      this.errors.set(job.key, message);
      await appendFile(this.store.logPath(training.id), '').catch(() => {});
      console.warn('[training] Checking remote launch:', message);
    }
    void this.refresh(training, job);
  }

  /** Same reconnect behavior as supervised training. The payload is the dataset, not saved examples. */
  async launchRlvr(
    training: Training,
    body: { scripts: Record<string, string>; score: string; config: RlvrConfig; dataset: string | null; adapter: string | null },
  ): Promise<void> {
    const job = training.remote!;
    this.watching.add(job.key);
    try {
      await ssh(job, 'start', { input: uploadRlvr(body) });
    } catch (error) {
      const message = (error as Error).message;
      this.errors.set(job.key, message);
      await appendFile(this.store.logPath(training.id), '').catch(() => {});
      console.warn('[training] Checking remote launch:', message);
    }
    void this.refresh(training, job);
  }

  /** Called when populating the sidebar, including after relaunch. */
  watch(training: Training): void {
    const job = training.remote;
    if (training.status !== 'running' || !job || this.watching.has(job.key)) return;
    this.watching.add(job.key);
    void this.refresh(training, job);
  }

  detail(detail: TrainingDetail): TrainingDetail {
    return { ...detail, connectionError: this.errors.get(detail.remote!.key) };
  }

  private async refresh(training: Training, job: RemoteJob): Promise<void> {
    let changed = false;
    try {
      await this.requireHost(job.host);
      const file = this.store.logPath(training.id);
      const offset = await stat(file).then((s) => s.size, () => 0);
      const result = JSON.parse(await ssh(job, 'status', { offset }));
      const { status, log } = result;
      if (!['running', 'finished', 'stopped', 'error'].includes(status) || typeof log !== 'string') {
        throw new Error('Invalid remote training status.');
      }
      if (log) await appendFile(file, Buffer.from(log, 'base64'));
      if (status !== 'running') {
        const error = status === 'error'
          ? (typeof result.error === 'string' && result.error) || 'Remote training failed. See the log.'
          : null;
        await this.store.write({ ...training, status, finishedAt: new Date().toISOString(), error });
        this.watching.delete(job.key);
      }
      changed = this.errors.delete(job.key) || !!log || status !== 'running';
    } catch (error) {
      const message = (error as Error).message;
      changed = message !== this.errors.get(job.key);
      this.errors.set(job.key, message);
    }
    if (changed) this.onChanged();
    if (this.watching.has(job.key)) setTimeout(() => void this.refresh(training, job), REFRESH_MS);
  }

  async download(id: string): Promise<void> {
    const training = await this.store.read(id);
    if (!training?.remote || training.status !== 'finished') throw new Error('No remote adapter available.');
    const job = training.remote;
    await this.requireHost(job.host);
    const temp = await mkdtemp(path.join(this.store.dir(id), '.download-'));
    try {
      const config = path.join(temp, 'adapter_config.json');
      const weights = path.join(temp, 'adapter_model.safetensors');
      await ssh(job, 'config', { output: config });
      JSON.parse(await readFile(config, 'utf8'));
      await ssh(job, 'weights', { output: weights });
      if ((await stat(weights)).size < 8) throw new Error('Empty adapter.');
      await rename(temp, this.store.adapterDir(id));
      this.onChanged();
    } finally {
      await rm(temp, { force: true, recursive: true });
    }
  }
}
