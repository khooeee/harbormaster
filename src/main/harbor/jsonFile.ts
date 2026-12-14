import { readFile, stat } from 'node:fs/promises';

export async function readJsonFile<T>(file: string, maxChars = 8_000_000): Promise<T | null> {
  try {
    const info = await stat(file);
    if (!info.isFile() || info.size > maxChars) return null;
    return JSON.parse(await readFile(file, 'utf8')) as T;
  } catch {
    return null;
  }
}
