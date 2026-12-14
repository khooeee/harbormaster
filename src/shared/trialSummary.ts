import type { TrialStatus } from './trialStatus';

export interface TrialSummary {
  name: string;
  taskName: string;
  path: string;
  status: TrialStatus;
  reward: number | null;
  exception: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  durationMs: number | null;
  inputTokens: number | null;
  outputTokens: number | null;
  episodes: number | null;
}
