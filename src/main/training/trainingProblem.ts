import { shellEnv } from '../shellEnv/shellEnv';
import { findUv } from './findUv';

/** Why this computer cannot train or run a trained model, or null. */
export async function trainingProblem(): Promise<string | null> {
  if (process.platform !== 'darwin' || process.arch !== 'arm64') return 'Training needs a Mac with Apple Silicon.';
  if (!findUv(await shellEnv.get())) return 'Training needs uv. Install it with "brew install uv", then restart Skipper.';
  return null;
}
