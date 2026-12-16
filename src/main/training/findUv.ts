import { findCommand } from '../runner/findCommand';

/** Finds `uv`, which downloads and runs the trainer, searching the `PATH` and `UV_BIN` in `env`. */
export function findUv(env: NodeJS.ProcessEnv): string | null {
  return findCommand('uv', env.UV_BIN, env);
}
