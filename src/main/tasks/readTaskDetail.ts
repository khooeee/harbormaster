import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { TaskDetail } from '../../shared/task.ts';
import { taskField } from '../../shared/taskField.ts';
import { listTaskFiles } from './listTaskFiles.ts';
import { readTaskConfig } from './readTaskConfig.ts';

/** A task's instruction, settings, and files. Null when the folder has no `task.toml`. */
export async function readTaskDetail(taskDir: string): Promise<TaskDetail | null> {
  const config = await readTaskConfig(taskDir);
  const files = await listTaskFiles(taskDir);
  if (!files.some((file) => file.path === 'task.toml')) return null;
  const instruction = await readFile(path.join(taskDir, 'instruction.md'), 'utf8').catch(() => null);
  return {
    name: taskField(config, 'task', 'name') ?? path.basename(taskDir),
    path: taskDir,
    instruction,
    config,
    files,
  };
}
