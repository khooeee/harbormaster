import { open } from 'node:fs/promises';
import path from 'node:path';
import { isInside } from '../../shared/isInside.ts';
import type { TaskFileText } from '../../shared/task.ts';

const MAX_BYTES = 512 * 1024;

/** The text of a file in a task folder. Binary and very large files return a reason instead. */
export async function readTaskFile(taskDir: string, relativePath: string): Promise<TaskFileText> {
  const full = path.resolve(taskDir, relativePath);
  if (!isInside(full, taskDir)) throw new Error('That file is outside the task folder.');
  const file = await open(full, 'r');
  try {
    const { size } = await file.stat();
    if (size > MAX_BYTES) return { reason: `Too large to show (${Math.round(size / 1024)} KB).` };
    const buffer = await file.readFile();
    if (buffer.subarray(0, 8000).includes(0)) return { reason: 'Binary file.' };
    return { text: buffer.toString('utf8') };
  } finally {
    await file.close();
  }
}
