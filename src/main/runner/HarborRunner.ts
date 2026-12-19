import { spawn, type ChildProcess } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { BrowserWindow } from 'electron';
import { harborJobName } from '../../shared/harborJobName';
import { harborResumeArgs } from '../../shared/harborResumeArgs';
import { harborRunArgs } from '../../shared/harborRunArgs';
import { harborRunEnv } from '../../shared/harborRunEnv';
import type { DatasetSource } from '../../shared/datasetSource';
import { requestSource } from '../../shared/requestSource';
import { runFailureMessage } from '../../shared/runFailureMessage';
import type { RunRequest } from '../../shared/runRequest';
import type { RunState } from '../../shared/runState';
import { tailText } from '../../shared/tailText';
import { shellEnv } from '../shellEnv/shellEnv';
import { findHarbor } from './findHarbor';

interface ActiveRun {
  state: RunState;
  child: ChildProcess;
  stopRequested: boolean;
}

const LOG_LIMIT = 200_000;

export class HarborRunner {
  private runs = new Map<string, ActiveRun>();

  list(): RunState[] {
    return [...this.runs.values()]
      .map((run) => run.state)
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  }

  async startRun(request: RunRequest): Promise<RunState> {
    const base = await shellEnv.get();
    const harbor = findHarbor(base);
    // Named here so the run can be matched to its job before Harbor saves it.
    const jobName = harborJobName(new Date());
    const args = harborRunArgs(request, jobName);
    const env = harborRunEnv(request, base);
    await mkdir(request.jobsDir, { recursive: true });
    return this.launch('run', harbor, args, request.jobsDir, env, path.join(request.jobsDir, jobName), request.jobsDir, requestSource(request));
  }

  async resumeJob(jobPath: string): Promise<RunState> {
    const env = { ...(await shellEnv.get()) };
    const harbor = findHarbor(env);
    const args = harborResumeArgs(jobPath);
    env.OPENAI_API_KEY = env.OPENAI_API_KEY || 'dummy';
    return this.launch('resume', harbor, args, jobPath, env, jobPath, path.dirname(jobPath));
  }

  async execCli(args: string[], cwd: string): Promise<RunState> {
    const env = await shellEnv.get();
    const harbor = findHarbor(env);
    return this.launch('cli', harbor, args, cwd, env, null, null);
  }

  stop(id: string): void {
    const run = this.runs.get(id);
    if (!run || run.state.status !== 'running') return;
    run.stopRequested = true;
    run.child.kill('SIGINT');
  }

  notifyJobsChanged(): void {
    this.emitJobsChanged();
  }

  private launch(kind: RunState['kind'], command: string, args: string[], cwd: string, env: NodeJS.ProcessEnv, jobPath: string | null, jobsDir: string | null, source: DatasetSource | null = null): RunState {
    const id = randomUUID();
    const state: RunState = {
      id,
      kind,
      command: [command, ...args],
      cwd,
      status: 'running',
      exitCode: null,
      signal: null,
      startedAt: new Date().toISOString(),
      finishedAt: null,
      log: '',
      jobPath,
      jobsDir,
      source,
      error: null,
    };
    const child = spawn(command, args, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] });
    const run: ActiveRun = { state, child, stopRequested: false };
    this.runs.set(id, run);

    child.stdout?.on('data', (chunk: Buffer) => this.append(id, chunk.toString('utf8')));
    child.stderr?.on('data', (chunk: Buffer) => this.append(id, chunk.toString('utf8')));
    child.on('error', (error) => {
      state.error = error.message;
      state.status = 'error';
      state.finishedAt = new Date().toISOString();
      this.emitState(state);
      this.emitJobsChanged();
    });
    child.on('close', (code, signal) => {
      state.exitCode = code;
      state.signal = signal;
      state.finishedAt = new Date().toISOString();
      state.status = state.status === 'error' ? 'error' : run.stopRequested || signal === 'SIGINT' ? 'stopped' : 'exited';
      if (state.status === 'exited' && code !== 0) {
        state.status = 'error';
        state.error = runFailureMessage(state.log, code, signal);
      }
      this.emitState(state);
      this.emitJobsChanged();
    });

    this.emitState(state);
    return state;
  }

  private append(id: string, chunk: string): void {
    const run = this.runs.get(id);
    if (!run) return;
    run.state.log = tailText(run.state.log + chunk, LOG_LIMIT);
    for (const window of BrowserWindow.getAllWindows()) {
      window.webContents.send('run:chunk', { id, chunk });
    }
  }

  private emitState(state: RunState): void {
    for (const window of BrowserWindow.getAllWindows()) {
      window.webContents.send('run:state', state);
    }
  }

  private emitJobsChanged(): void {
    for (const window of BrowserWindow.getAllWindows()) {
      window.webContents.send('jobs:changed', {});
    }
  }
}
