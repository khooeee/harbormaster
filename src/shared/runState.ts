export type RunKind = 'run' | 'resume' | 'cli';
export type RunStatus = 'running' | 'exited' | 'error' | 'stopped';

export interface RunState {
  id: string;
  kind: RunKind;
  command: string[];
  cwd: string;
  status: RunStatus;
  exitCode: number | null;
  signal: string | null;
  startedAt: string;
  finishedAt: string | null;
  log: string;
  jobPath: string | null;
  jobsDir: string | null;
  error: string | null;
}
