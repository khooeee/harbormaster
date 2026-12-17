import { spawn } from 'node:child_process';
import { shellEnv } from '../shellEnv/shellEnv';
import { findUv } from './findUv';

import { sshArgs } from '../../shared/sshArgs';
import type { RemoteJob } from '../../shared/trainingTarget';
import control from './worker/remote.py?raw';

export interface ToolProcess {
  stop: () => void;
}

/** Runs uv locally or through a private SSH tunnel for remote testing. `onExit` gets the exit code, or null when it was stopped or never started. */
export async function spawnTool({
  tunnel,
  args,
  cwd,
  onOutput,
  onExit,
}: {
  tunnel?: { job: RemoteJob; port: number };
  args: string[];
  cwd: string;
  onOutput: (chunk: string) => void;
  onExit: (code: number | null, error: string | null) => void;
}): Promise<ToolProcess> {
  const env = await shellEnv.get();
  const uv = tunnel ? 'ssh' : findUv(env);
  if (!uv) throw new Error('uv not found. Install it or set UV_BIN.');
  const command = tunnel ? sshArgs(control, tunnel.job, 'serve', tunnel.port) : args;
  const child = spawn(uv, command, {
    cwd,
    env: { ...env, PYTHONUNBUFFERED: '1' },
    stdio: 'pipe',
    // Its own process group, so stopping reaches the tool that uv started as well as uv.
    detached: true,
  });
  child.stdin.on('error', () => {}); // SSH may fail before reading the request.
  if (tunnel) child.stdin.write(JSON.stringify(args) + '\n');
  else child.stdin.end();
  let ended = false;
  const end = (code: number | null, error: string | null) => {
    if (ended) return;
    ended = true;
    onExit(code, error);
  };
  child.stdout.setEncoding('utf8').on('data', onOutput);
  child.stderr.setEncoding('utf8').on('data', onOutput);
  child.on('error', (error) => end(null, error.message));
  child.on('close', (code) => end(code, null));
  return {
    stop: () => {
      if (ended || child.pid == null) return;
      try {
        process.kill(-child.pid, 'SIGTERM');
      } catch {
        // Already gone.
      }
    },
  };
}
