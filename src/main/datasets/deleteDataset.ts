import { rm, stat } from 'node:fs/promises';
import { isInside } from '../../shared/isInside';
import { datasetsRoot } from '../paths';

/** Removes a dataset folder. Only folders under `datasets/` qualify; `samples/` stays untouched. */
export async function deleteDatasetDir(dir: string): Promise<void> {
  const root = datasetsRoot();
  if (dir === root || !isInside(dir, root)) {
    throw new Error(`Only datasets inside ${root} can be deleted from the app.`);
  }
  if (!(await stat(dir)).isDirectory()) throw new Error(`${dir} is not a folder.`);
  await rm(dir, { recursive: true });
}
