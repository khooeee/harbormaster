import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import type { TaskFile } from '../../shared/task.ts';

/** Stops listing here so a task with a large environment does not stall the page. */
const MAX_FILES = 500;

/** Every file in a task folder, sorted by path, skipping hidden ones. */
export async function listTaskFiles(taskDir: string): Promise<TaskFile[]> {
  const files: TaskFile[] = [];
  const walk = async (dir: string) => {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (files.length >= MAX_FILES || entry.name.startsWith('.')) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(full);
      } else if (entry.isFile()) {
        files.push({ path: path.relative(taskDir, full), size: (await stat(full)).size });
      }
    }
  };
  await walk(taskDir);
  return files.sort((a, b) => a.path.localeCompare(b.path));
}
