import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';

async function isDir(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
}

async function isFile(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
}

/** The trial folders of a job, in name order. */
export async function trialDirsInJob(jobPath: string): Promise<string[]> {
  try {
    const entries = await readdir(jobPath, { withFileTypes: true });
    const dirs = await Promise.all(entries.filter((entry) => entry.isDirectory()).map(async (entry) => {
      const trialPath = path.join(jobPath, entry.name);
      return (await isDir(path.join(trialPath, 'agent'))) ||
        (await isDir(path.join(trialPath, 'verifier'))) ||
        (await isFile(path.join(trialPath, 'result.json')))
        ? trialPath
        : null;
    }));
    return dirs.filter((dir): dir is string => Boolean(dir)).sort();
  } catch {
    return [];
  }
}
