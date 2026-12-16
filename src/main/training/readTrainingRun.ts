import { TRAINING_AGENT } from '../../shared/trainingAgent';
import type { TrainingRun } from '../../shared/trainingRun';
import { summarizeJobDir } from '../harbor/summarizeJob';
import { readAttempts } from './readAttempts';

/** What a saved run offers for training. */
export async function readTrainingRun(jobPath: string, maxTokens: number): Promise<TrainingRun> {
  const run: TrainingRun = { jobPath, attempts: 0, skippedAttempts: 0, examples: 0, tooLong: 0, tasks: [], problem: null };
  const job = await summarizeJobDir(jobPath);
  if (job?.agent !== TRAINING_AGENT) return { ...run, problem: 'Only Terminus 2 runs can be used' };
  if (job.passed === 0) return { ...run, problem: 'No passing attempts' };

  const tasks = new Set<string>();
  let problem: string | null = null;
  for (const attempt of await readAttempts(jobPath)) {
    if ('problem' in attempt) {
      problem ??= attempt.problem;
      run.skippedAttempts += 1;
      continue;
    }
    const usable = attempt.examples.filter((example) => example.tokens <= maxTokens).length;
    run.attempts += 1;
    run.examples += usable;
    run.tooLong += attempt.examples.length - usable;
    if (usable > 0) tasks.add(attempt.task);
  }
  run.tasks = [...tasks];
  if (run.examples === 0) run.problem = problem ?? (run.tooLong > 0 ? 'Every example is too long' : 'No usable replies');
  return run;
}
