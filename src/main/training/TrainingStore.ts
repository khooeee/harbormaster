import { mkdir, readdir, rm, stat, writeFile } from 'node:fs/promises';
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
    return readJsonFile<Training>(path.join(this.dir(id), 'training.json'));
  }

  async write(training: Training): Promise<void> {
    await mkdir(this.dir(training.id), { recursive: true });
    await writeFile(path.join(this.dir(training.id), 'training.json'), JSON.stringify(training, null, 2), 'utf8');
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
    const { text, train, heldBack } = parseTrainingLog(log ?? '');
    return { ...training, train, heldBack, log: tailText(text, LOG_LIMIT), hasModel };
  }

  async hasModel(id: string): Promise<boolean> {
    return stat(path.join(this.adapterDir(id), 'adapters.safetensors')).then((info) => info.isFile(), () => false);
  }
}
