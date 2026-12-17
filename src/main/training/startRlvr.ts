import { execFile } from 'node:child_process';
import { mkdir, readdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { datasetSlug } from '../../shared/datasetSlug';
import { rlvrConfig, rlvrProblem, rlvrTaskSplit, type RlvrConfig } from '../../shared/rlvr';
import type { Training } from '../../shared/training';
import type { TrainingRequest } from '../../shared/trainingRequest';
import type { Device } from '../../shared/trainingTarget';
import { readTaskName } from '../datasets/discoverDatasets';
import type { TrainingStore } from './TrainingStore';
import cuda from './worker/rlvr_cuda.py?raw';
import mac from './worker/rlvr_mac.py?raw';
import score from './worker/rlvr_score.py?raw';

const exec = promisify(execFile);

export interface PreparedRlvr {
  training: Training;
  config: RlvrConfig;
  entry: 'rlvr_mac.py' | 'rlvr_cuda.py';
  source: string;
  /** Sent to an SSH machine. The Mac worker stays here. */
  scripts: Record<string, string>;
  score: string;
  datasetArchive: string | null;
  adapterArchive: string | null;
}

async function taskNames(runPath: string): Promise<string[]> {
  const entries = await readdir(runPath, { withFileTypes: true }).catch(() => []);
  const names: string[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
    const dir = path.join(runPath, entry.name);
    if (!(await stat(path.join(dir, 'task.toml')).then(() => true, () => false))) continue;
    names.push(await readTaskName(dir));
  }
  return [...new Set(names)].sort();
}

async function pack(source: string, archive: string): Promise<void> {
  await exec('tar', ['--exclude', 'jobs', '-czf', archive, '-C', source, '.']);
}

/** Writes `rlvr.json` and the score helper. The runner starts the entry script. */
export async function prepareRlvr(store: TrainingStore, request: TrainingRequest, device: Device, id: string): Promise<PreparedRlvr> {
  const options = request.rlvr;
  if (request.method !== 'rlvr' || !options) throw new Error('RLVR options are missing.');
  const problem = rlvrProblem(options);
  if (problem) throw new Error(problem);
  if (!request.baseModel.trim()) throw new Error('Base model is required.');
  const runPath = options.runPath;
  if (!(await stat(runPath).then((info) => info.isDirectory(), () => false))) throw new Error('That dataset is no longer on disk.');
  if (!request.host) {
    await exec('docker', ['info'], { timeout: 15_000 }).catch(() => {
      throw new Error('RLVR needs Docker running, so tasks can use their sandboxes.');
    });
  }
  const names = await taskNames(runPath);
  const tasks = rlvrTaskSplit(names);
  if (!tasks) throw new Error('The dataset needs at least 2 tasks, so one can be held back.');
  if (options.startFrom) {
    const prior = await store.read(options.startFrom);
    if (!prior) throw new Error('That training is no longer on disk.');
    if ((prior.device ?? 'mac') !== device) throw new Error('Start from a training made on the same kind of machine.');
    if (prior.baseModel !== request.baseModel.trim()) throw new Error('The base model has to match the training you are starting from.');
    if (!(await store.hasModel(options.startFrom))) throw new Error('Download that adapter first.');
  }
  const remote = Boolean(request.host);
  const config = rlvrConfig(request.baseModel.trim(), options, tasks, {
    datasetPath: remote ? 'dataset' : runPath,
    adapter: options.startFrom ? (remote ? 'start-adapter' : store.adapterDir(options.startFrom)) : null,
  });
  const dir = store.dir(id);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, 'rlvr.json'), JSON.stringify(config, null, 2), { mode: 0o600 });
  await writeFile(path.join(dir, 'rlvr_score.py'), score, { mode: 0o600 });
  const datasetArchive = remote ? path.join(dir, 'dataset.tgz') : null;
  const adapterArchive = remote && options.startFrom ? path.join(dir, 'adapter.tgz') : null;
  if (datasetArchive) await pack(runPath, datasetArchive);
  if (adapterArchive && options.startFrom) await pack(store.adapterDir(options.startFrom), adapterArchive);
  const entry = device === 'mac' ? 'rlvr_mac.py' : 'rlvr_cuda.py';
  const training: Training = {
    id,
    baseModel: request.baseModel.trim(),
    device,
    method: 'rlvr',
    maxTurns: options.maxTurns,
    startFrom: options.startFrom,
    datasets: request.datasets,
    attempts: options.attempts,
    examples: tasks.train.length,
    heldBackTasks: tasks.heldBack.length,
    steps: options.steps,
    status: 'running',
    createdAt: new Date().toISOString(),
    finishedAt: null,
    error: null,
  };
  return {
    training, config, entry, source: entry === 'rlvr_mac.py' ? mac : cuda,
    scripts: { 'rlvr_cuda.py': cuda }, score, datasetArchive, adapterArchive,
  };
}

export function trainingId(name: string): string {
  return datasetSlug(name.trim().replaceAll('@', '-'));
}

export async function removeArchives(prepared: PreparedRlvr): Promise<void> {
  if (prepared.datasetArchive) await rm(prepared.datasetArchive, { force: true });
  if (prepared.adapterArchive) await rm(prepared.adapterArchive, { force: true });
}
