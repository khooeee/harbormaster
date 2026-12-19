import type { DatasetSource } from './datasetSource';
import type { JobStatus } from './jobStatus';

export interface JobSummary {
  id: string;
  name: string;
  path: string;
  folder: string;
  jobsDir: string;
  dataset: string | null;
  source: DatasetSource;
  agent: string | null;
  model: string | null;
  startedAt: string | null;
  updatedAt: string | null;
  finishedAt: string | null;
  status: JobStatus;
  score: string;
  passed: number;
  failed: number;
  errored: number;
  cancelled: number;
  pending: number;
  total: number;
  /** Distinct tasks the job covers; null when its lock file is unreadable. */
  tasks: number | null;
  graded: number;
  completed: number;
  inputTokens: number | null;
  outputTokens: number | null;
  costUsd: number | null;
}
