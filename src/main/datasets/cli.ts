import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { CliResult } from '../../shared/dataset';
import { findHarbor } from '../runner/findHarbor';
import { shellEnv } from '../shellEnv/shellEnv';

const execFileAsync = promisify(execFile);
const MAX_BUFFER = 16 * 1024 * 1024;
const TIMEOUT_MS = 120_000;

export async function runHarborCli(args: string[], cwd: string): Promise<CliResult> {
  try {
    const env = await shellEnv.get();
    const harbor = findHarbor(env);
    const { stdout, stderr } = await execFileAsync(harbor, args, { cwd, env, maxBuffer: MAX_BUFFER, timeout: TIMEOUT_MS });
    return { ok: true, exitCode: 0, stdout: String(stdout), stderr: String(stderr) };
  } catch (error) {
    const failure = error as { code?: number | string; stdout?: string; stderr?: string; message?: string };
    const exitCode = typeof failure.code === 'number' ? failure.code : null;
    return {
      ok: false,
      exitCode,
      stdout: String(failure.stdout ?? ''),
      stderr: String(failure.stderr ?? failure.message ?? ''),
    };
  }
}
