import type { JobDetail } from './jobDetail';
import type { JobSummary } from './jobSummary';
import type { AppPaths } from './appPaths';
import type { EphemeralState } from './ephemeral';
import type { AppSettings } from './settings';
import type { RunRequest } from './runRequest';
import type { RunState } from './runState';
import type { TrialDetail } from './trialDetail';

export interface HarborApi {
  listJobs(): Promise<JobSummary[]>;
  getJob(jobPath: string): Promise<JobDetail>;
  getTrial(trialPath: string): Promise<TrialDetail>;
  listRuns(): Promise<RunState[]>;
  startRun(request: RunRequest): Promise<RunState>;
  resumeJob(jobPath: string): Promise<RunState>;
  stopRun(id: string): Promise<void>;
  pickFolder(startPath?: string): Promise<string | null>;
  getSettings(): Promise<AppSettings>;
  getPaths(): Promise<AppPaths>;
  updateSettings(patch: Partial<AppSettings>): Promise<AppSettings>;
  getEphemeral(): Promise<EphemeralState>;
  updateEphemeral(patch: Partial<EphemeralState>): Promise<EphemeralState>;
  openSettings(): Promise<void>;
  onRunChunk(cb: (payload: { id: string; chunk: string }) => void): () => void;
  onRunState(cb: (payload: RunState) => void): () => void;
  onJobsChanged(cb: () => void): () => void;
}
