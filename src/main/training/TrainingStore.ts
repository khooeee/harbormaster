import { mkdir, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseTrainingLog } from '../../shared/parseTrainingLog';
import { tailText } from '../../shared/tailText';
import type { Training, TrainingDetail } from '../../shared/training';
import { readJsonFile } from '../harbor/jsonFile';
import { readTextFile } from '../harbor/textFile';
import { trainingsRoot } from '../paths';

const LOG_LIMIT = 200_000;

/** Trainings on disk, one folder each under `trainings/`. */
export class TrainingStore {
  dir(id: string): string {
    // The id comes from the renderer and names a folder that can be deleted.
    if (!id || id !== path.basename(id) || id.startsWith('.')) throw new Error(`Not a training: ${id}`);
    return path.join(trainingsRoot(), id);
  }

  dataDir(id: string): string {
    return path.join(this.dir(id), 'data');
  }

  adapterDir(id: string): string {
    return path.join(this.dir(id), 'adapters');
  }

  logPath(id: string): string {
    return path.join(this.dir(id), 'train.log');
  }

  async exists(id: string): Promise<boolean> {
    return stat(this.dir(id)).then(() => true, () => false);
  }

  read(id: string): Promise<Training | null> {
    return readJsonFile<Training>(path.join(this.dir(id), 'training.json')).then((value) => value?.id === id ? value : null);
  }

  async write(training: Training): Promise<void> {
    await mkdir(this.dir(training.id), { recursive: true });
    const file = path.join(this.dir(training.id), 'training.json');
    await writeFile(file + '.tmp', JSON.stringify(training, null, 2), 'utf8');
    await rename(file + '.tmp', file);
  }

  async remove(id: string): Promise<void> {
    await rm(this.dir(id), { recursive: true, force: true });
  }

  /** Newest first. */
  async list(): Promise<Training[]> {
    const entries = await readdir(trainingsRoot(), { withFileTypes: true }).catch(() => []);
    const folders = entries.filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'));
    const trainings = await Promise.all(folders.map((entry) => this.read(entry.name)));
    return trainings
      .filter((training): training is Training => training != null)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async detail(id: string): Promise<TrainingDetail | null> {
    const training = await this.read(id);
    if (!training) return null;
    const [log, hasModel] = await Promise.all([readTextFile(this.logPath(id)), this.hasModel(id)]);
    const { text, train, heldBack, rewards, heldPass } = parseTrainingLog(log ?? '');
    return {
      ...training, train, heldBack, rewards, heldPass, log: tailText(text, LOG_LIMIT),
      hasModel: training.remote ? training.status === 'finished' : hasModel,
      downloaded: !!training.remote && hasModel,
    };
  }

  async hasModel(id: string): Promise<boolean> {
    const files = await readdir(this.adapterDir(id)).catch((): string[] => []);
    return files.includes('adapter_config.json') &&
      (files.includes('adapters.safetensors') || files.includes('adapter_model.safetensors'));
  }
}
