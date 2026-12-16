import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { splitByTask } from '../../shared/splitByTask';
import type { TrainingExample } from '../../shared/trainingExamples';
import { readAttempts } from './readAttempts';

type TaskExample = TrainingExample & { task: string };

function jsonLines(examples: TaskExample[]): string {
  return examples.map(({ messages }) => `${JSON.stringify({ messages })}\n`).join('');
}

/** Writes the files the trainer reads, and returns what went into them. */
export async function writeTrainingData(
  dataDir: string,
  jobPaths: string[],
  maxTokens: number,
): Promise<{ attempts: number; trainExamples: number; examples: number; heldBackTasks: number }> {
  let attempts = 0;
  const examples: TaskExample[] = [];
  for (const jobPath of jobPaths) {
    for (const attempt of await readAttempts(jobPath)) {
      if ('problem' in attempt) continue;
      attempts += 1;
      for (const example of attempt.examples) {
        if (example.tokens <= maxTokens) examples.push({ ...example, task: attempt.task });
      }
    }
  }
  const split = splitByTask(examples);
  if (!split) throw new Error('Choose runs that cover at least 2 tasks. One is held back to check progress.');
  await mkdir(dataDir, { recursive: true });
  await writeFile(path.join(dataDir, 'train.jsonl'), jsonLines(split.train), 'utf8');
  await writeFile(path.join(dataDir, 'valid.jsonl'), jsonLines(split.heldBack), 'utf8');
  return {
    attempts,
    trainExamples: split.train.length,
    examples: examples.length,
    heldBackTasks: new Set(split.heldBack.map((example) => example.task)).size,
  };
}
