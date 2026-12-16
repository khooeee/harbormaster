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

/** Finds a command line tool in the usual install folders, then on the `PATH` in `env`. */
export function findCommand(name: string, override: string | undefined, env: NodeJS.ProcessEnv): string | null {
  const candidates = [
    override,
    path.join(os.homedir(), '.local', 'bin', name),
    `/opt/homebrew/bin/${name}`,
    `/usr/local/bin/${name}`,
  ].filter((candidate): candidate is string => Boolean(candidate));

  for (const candidate of candidates) {
    if (executable(candidate)) return candidate;
  }

  const which = spawnSync('which', [name], { encoding: 'utf8', env });
  const found = which.stdout?.trim().split('\n')[0];
  return found && existsSync(found) ? found : null;
}
