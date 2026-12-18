import { readdir } from 'node:fs/promises';
import path from 'node:path';
import type { RegistryTasks } from '../../shared/task';
import { taskDirsIn } from '../datasets/taskDirsIn';
import { readTaskSummary } from '../tasks/readTaskSummary';
import { registryTasksDir } from './registryTasksDir';

/** Tasks already downloaded for a registry dataset, sorted by name. */
export async function listRegistryTasks(dataset: string): Promise<RegistryTasks> {
  const dir = registryTasksDir(dataset);
  const children = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const nested = children.filter((entry) => entry.isDirectory()).map((entry) => taskDirsIn(path.join(dir, entry.name)));
  const taskDirs = (await Promise.all(nested)).flat();
  const tasks = await Promise.all(taskDirs.map(readTaskSummary));
  tasks.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  return { dir, tasks };
}
