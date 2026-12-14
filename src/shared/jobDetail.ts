import type { JobSummary } from './jobSummary';
import type { TrialSummary } from './trialSummary';

export interface JobDetail extends JobSummary {
  trials: TrialSummary[];
  invocation: string[];
  jobLog: string | null;
}
