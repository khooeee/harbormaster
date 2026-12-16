import { EXAMPLES_PER_UPDATE } from './trainingSteps.ts';

// The base model may count a few more tokens than the model that made the run, and the trainer cuts
// off the end of anything over its limit, which is the reply to learn.
const LENGTH_MARGIN = 1.25;

/** Arguments for `mlx_lm.lora`. */
export function trainerArgs({
  baseModel,
  dataDir,
  adapterDir,
  steps,
  maxTokens,
}: {
  baseModel: string;
  dataDir: string;
  adapterDir: string;
  steps: number;
  maxTokens: number;
}): string[] {
  const checkEvery = Math.max(EXAMPLES_PER_UPDATE, Math.round(steps / 10));
  return [
    '--train',
    '--model', baseModel,
    '--data', dataDir,
    '--adapter-path', adapterDir,
    // Learn only the last reply of each example, not the conversation before it.
    '--mask-prompt',
    '--grad-checkpoint',
    '--batch-size', '1',
    '--grad-accumulation-steps', String(EXAMPLES_PER_UPDATE),
    '--iters', String(steps),
    '--steps-per-report', String(Math.max(1, Math.round(steps / 100))),
    '--steps-per-eval', String(checkEvery),
    '--save-every', String(checkEvery),
    '--max-seq-length', String(Math.ceil(maxTokens * LENGTH_MARGIN)),
  ];
}
