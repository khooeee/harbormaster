import { spawn } from 'node:child_process';
import { shellEnv } from '../shellEnv/shellEnv';
import { findUv } from './findUv';

// Pinned because the app reads this version's progress output. uv downloads it on first use.
const MLX_LM = 'mlx-lm==0.32.2';

export interface MlxProcess {
  stop: () => void;
}

/** Starts an MLX command line tool. `onExit` gets the exit code, or null when it was stopped or never started. */
export async function spawnMlx({
  tool,
  args,
  cwd,
  onOutput,
  onExit,
}: {
  tool: 'mlx_lm.lora' | 'mlx_lm.server';
  args: string[];
  cwd: string;
  onOutput: (chunk: string) => void;
  onExit: (code: number | null, error: string | null) => void;
}): Promise<MlxProcess> {
  const env = await shellEnv.get();
  const uv = findUv(env);
  if (!uv) throw new Error('uv not found. Install it or set UV_BIN.');
  const child = spawn(uv, ['tool', 'run', '--from', MLX_LM, tool, ...args], {
    cwd,
    env: { ...env, PYTHONUNBUFFERED: '1' },
    stdio: ['ignore', 'pipe', 'pipe'],
    // Its own process group, so stopping reaches the tool that uv started as well as uv.
    detached: true,
  });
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
