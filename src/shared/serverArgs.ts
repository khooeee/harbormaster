import { SERVED_MODEL_MAX_OUTPUT, type ModelVariant } from './servedModel.ts';
import type { Training } from './training';

/** All servers receive default_model through the proxy, including the warm-up request. */
export function serverArgs(
  training: Pick<Training, 'baseModel' | 'device'>,
  variant: ModelVariant,
  port: number,
  apiKey: string,
): string[] {
  const bind = ['--host', '127.0.0.1', '--port', String(port)];
  const trained = variant === 'trained';
  if (training.device === 'cuda') {
    return [
      'tool', 'run', '--python', '3.12', '--from', 'vllm==0.35.0',
      'vllm', 'serve', training.baseModel, ...bind, '--api-key', apiKey,
      '--served-model-name', trained ? 'skipper-base' : 'default_model',
      ...(trained ? ['--enable-lora', '--lora-modules', 'default_model=./adapters'] : []),
    ];
  }
  return [
    'tool', 'run', '--from', 'mlx-lm==0.32.2', 'mlx_lm.server', '--model', training.baseModel,
    ...(trained ? ['--adapter-path', './adapters'] : []), ...bind,
    '--max-tokens', String(SERVED_MODEL_MAX_OUTPUT), '--temp', '0.6', '--top-p', '0.95',
  ];
}
