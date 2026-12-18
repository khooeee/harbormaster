import path from 'node:path';
import type { TaskDetail } from '../../shared/task.ts';
import { taskField } from '../../shared/taskField.ts';
import { listTaskFiles } from './listTaskFiles.ts';
import { readTaskConfig } from './readTaskConfig.ts';

/** A task's settings and files. Null when the folder has no `task.toml`. */
export async function readTaskDetail(taskDir: string): Promise<TaskDetail | null> {
  const config = await readTaskConfig(taskDir);
  const files = await listTaskFiles(taskDir);
  if (!files.some((file) => file.path === 'task.toml')) return null;
  return {
    name: taskField(config, 'task', 'name') ?? path.basename(taskDir),
    path: taskDir,
    config,
    files,
  };
}
