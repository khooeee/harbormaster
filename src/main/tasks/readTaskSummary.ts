import path from 'node:path';
import type { TaskSummary } from '../../shared/task.ts';
import { taskField } from '../../shared/taskField.ts';
import { readTaskConfig } from './readTaskConfig.ts';

/** A task's name, difficulty, and category from its `task.toml`. The name falls back to the folder name. */
export async function readTaskSummary(taskDir: string): Promise<TaskSummary> {
  const config = await readTaskConfig(taskDir);
  return {
    name: taskField(config, 'task', 'name') ?? path.basename(taskDir),
    path: taskDir,
    difficulty: taskField(config, 'metadata', 'difficulty'),
    category: taskField(config, 'metadata', 'category'),
  };
}
