import { findCommand } from './findCommand';

/** Finds the `harbor` CLI, searching the `PATH` and `HARBOR_BIN` in `env`. */
export function findHarbor(env: NodeJS.ProcessEnv): string {
  const found = findCommand('harbor', env.HARBOR_BIN, env);
  if (!found) throw new Error('harbor CLI not found. Install it or set HARBOR_BIN.');
  return found;
}
