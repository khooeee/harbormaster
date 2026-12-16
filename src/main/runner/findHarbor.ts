import { spawnSync } from 'node:child_process';
import { accessSync, constants, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function executable(file: string): boolean {
  try {
    accessSync(file, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

/** Finds the `harbor` CLI, searching the `PATH` and `HARBOR_BIN` in `env`. */
export function findHarbor(env: NodeJS.ProcessEnv): string {
  const candidates = [
    env.HARBOR_BIN,
    path.join(os.homedir(), '.local', 'bin', 'harbor'),
    '/opt/homebrew/bin/harbor',
    '/usr/local/bin/harbor',
  ].filter((candidate): candidate is string => Boolean(candidate));

  for (const candidate of candidates) {
    if (executable(candidate)) return candidate;
  }

  const which = spawnSync('which', ['harbor'], { encoding: 'utf8', env });
  const found = which.stdout?.trim().split('\n')[0];
  if (found && existsSync(found)) return found;

  throw new Error('harbor CLI not found. Install it or set HARBOR_BIN.');
}
