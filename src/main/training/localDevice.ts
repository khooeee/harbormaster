import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { LocalDevice } from '../../shared/trainingTarget';
import { shellEnv } from '../shellEnv/shellEnv';
import { findUv } from './findUv';

export async function localDevice(): Promise<LocalDevice> {
  const device = process.platform === 'darwin' && process.arch === 'arm64'
    ? 'mac' : process.platform === 'linux' ? 'cuda' : null;
  if (!device) return { device, problem: 'Local training needs Apple Silicon or Linux with an NVIDIA GPU.' };
  const env = await shellEnv.get();
  if (!findUv(env)) return { device, problem: 'Install uv or set UV_BIN, then restart Skipper.' };
  if (device === 'cuda') {
    const gpu = await promisify(execFile)('nvidia-smi', ['-L'], { env, timeout: 10_000 }).catch(() => null);
    if (!gpu?.stdout.includes('GPU ')) return { device, problem: 'Local training needs an NVIDIA GPU and driver.' };
  }
  return { device, problem: null };
}
