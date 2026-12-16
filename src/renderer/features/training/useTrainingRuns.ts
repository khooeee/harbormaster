import { useEffect, useState } from 'react';
import type { DatasetGroup } from '../../../shared/datasetGroup';
import type { TrainingRun } from '../../../shared/trainingRun';

/** What each finished run offers for training, by job path. Null until read. */
export function useTrainingRuns(groups: DatasetGroup[], maxTokens: number): Map<string, TrainingRun> | null {
  const [runs, setRuns] = useState<Map<string, TrainingRun> | null>(null);
  // Groups are rebuilt on every refresh, so compare the runs themselves.
  const paths = groups.flatMap((group) => group.jobs.filter((job) => job.status !== 'running').map((job) => job.path)).join('\n');
  useEffect(() => {
    let current = true;
    void window.training.readRuns(paths ? paths.split('\n') : [], maxTokens)
      .then((next) => {
        if (current) setRuns(new Map(next.map((run) => [run.jobPath, run])));
      })
      .catch(() => {
        if (current) setRuns(new Map());
      });
    return () => {
      current = false;
    };
  }, [paths, maxTokens]);
  return runs;
}
