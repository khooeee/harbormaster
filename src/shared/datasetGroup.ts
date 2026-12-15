import type { DatasetSummary } from './dataset';
import type { JobSummary } from './jobSummary';
import type { RunState } from './runState';

/** A dataset and everything run against it. */
export interface DatasetGroup {
  key: string;
  name: string;
  /** Null when there are saved runs but no scanned local task files, as with registry datasets or folders outside `samples/` and `datasets/`. */
  dataset: DatasetSummary | null;
  /** Saved runs, newest first. */
  jobs: JobSummary[];
  /** Harbor processes started from the app this session, newest first. */
  runs: RunState[];
  running: boolean;
}
