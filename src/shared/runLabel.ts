import type { JobSummary } from './jobSummary';

/** Short name for a run. Harbor's own job names are timestamps. */
export function runLabel(job: Pick<JobSummary, 'model' | 'agent' | 'name'>): string {
  return job.model?.split('/').pop() || job.agent || job.name;
}
