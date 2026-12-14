import { open, readFile, stat } from 'node:fs/promises';

export async function readTextFile(file: string, maxChars = 8_000_000): Promise<string | null> {
  try {
    const info = await stat(file);
    if (!info.isFile()) return null;
    if (info.size <= maxChars) {
      return await readFile(file, 'utf8');
    }
    return null;
  } catch {
    return null;
  }
}

export async function readTailText(file: string, maxChars = 200_000): Promise<string | null> {
  try {
    const info = await stat(file);
    if (!info.isFile()) return null;
    const length = Math.min(info.size, maxChars);
    const buffer = Buffer.alloc(length);
    const handle = await open(file, 'r');
    try {
      await handle.read(buffer, 0, length, info.size - length);
    } finally {
      await handle.close();
    }
    return buffer.toString('utf8');
  } catch {
    return null;
  }
}
