import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';

/** Folders directly inside `dir` that hold a `task.toml`. Empty when `dir` is missing. */
export async function taskDirsIn(dir: string): Promise<string[]> {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  const candidates = entries.filter((entry) => entry.isDirectory() && !entry.name.startsWith('.')).map((entry) => path.join(dir, entry.name));
  const withTasks = await Promise.all(candidates.map(async (candidate) => {
    try {
      await stat(path.join(candidate, 'task.toml'));
      return candidate;
    } catch {
      return null;
    }
  }));
  return withTasks.filter((candidate): candidate is string => Boolean(candidate));
}
