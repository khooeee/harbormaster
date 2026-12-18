import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { parseTaskToml } from '../../shared/parseTaskToml.ts';
import type { TomlSection } from '../../shared/task.ts';

/** A task folder's `task.toml`, parsed for display. Empty when it is missing or unreadable. */
export async function readTaskConfig(taskDir: string): Promise<TomlSection[]> {
  try {
    return parseTaskToml(await readFile(path.join(taskDir, 'task.toml'), 'utf8'));
  } catch {
    return [];
  }
}
