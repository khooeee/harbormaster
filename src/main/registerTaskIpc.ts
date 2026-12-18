import { ipcMain } from 'electron';
import path from 'node:path';
import { isInside } from '../shared/isInside';
import { dataRoot } from './paths';
import { downloadRegistryTasks } from './registry/downloadRegistryTasks';
import { listRegistryTasks } from './registry/listRegistryTasks';
import type { HarborRunner } from './runner/HarborRunner';
import { readTaskDetail } from './tasks/readTaskDetail';
import { readTaskFile } from './tasks/readTaskFile';

/** Task folders the task page may read: local datasets and downloaded registry tasks. */
function checkedTaskDir(taskDir: string): string {
  const resolved = path.resolve(taskDir);
  if (!isInside(resolved, dataRoot())) throw new Error('That task is outside the Skipper data folder.');
  return resolved;
}

/** Handlers for the task page and a registry dataset's Tasks tab. */
export function registerTaskIpc(runner: HarborRunner): void {
  ipcMain.handle('tasks:detail', (_event, taskDir: string) => readTaskDetail(checkedTaskDir(taskDir)));
  ipcMain.handle('tasks:file', (_event, taskDir: string, relativePath: string) => readTaskFile(checkedTaskDir(taskDir), relativePath));
  ipcMain.handle('registry:tasks', (_event, dataset: string) => listRegistryTasks(dataset));
  ipcMain.handle('registry:downloadTasks', (_event, dataset: string) => downloadRegistryTasks(dataset, runner));
}
