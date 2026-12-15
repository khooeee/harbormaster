import type { JobStatus } from './jobStatus';
import type { JobSummary } from './jobSummary';
import type { RunState } from './runState';

/**
 * Status of a saved job, corrected by the app's own process for it when there is one.
 * The saved files alone look idle between trials, and stay "running" after a kill.
 */
export function liveJobStatus(job: Pick<JobSummary, 'path' | 'status'>, runs: RunState[]): JobStatus {
  const own = runs.filter((run) => run.jobPath === job.path);
  if (own.some((run) => run.status === 'running')) return 'running';
  if (own.length > 0 && job.status === 'running') return 'incomplete';
  return job.status;
}
