import type { DatasetGroup } from './datasetGroup';
import type { JobSummary } from './jobSummary';
import type { Training } from './training';
import { trainingModelName } from './trainingModelName.ts';

export interface TestResult {
  key: string;
  dataset: string;
  original: JobSummary | null;
  trained: JobSummary | null;
}

/**
 * The latest finished run of the trained and original models on each dataset that has either. Runs
 * older than the training tested a deleted one with the same name.
 */
export function testResults(training: Pick<Training, 'id' | 'baseModel' | 'createdAt'>, groups: DatasetGroup[]): TestResult[] {
  return groups.flatMap((group) => {
    const latest = (model: string, since = 0) =>
      group.jobs.find((job) => job.model === model && job.status === 'finished' && job.graded > 0 && Date.parse(job.startedAt ?? '') >= since) ?? null;
    const original = latest(trainingModelName(training, 'original'));
    const trained = latest(trainingModelName(training, 'trained'), Date.parse(training.createdAt));
    return original || trained ? [{ key: group.key, dataset: group.name, original, trained }] : [];
  });
}
