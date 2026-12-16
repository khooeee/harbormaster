import type { ModelVariant } from './servedModel';
import type { Training } from './training';

/** What a training's model, or the model it started from, is called in New run and in saved runs. */
export function trainingModelName(training: Pick<Training, 'id' | 'baseModel'>, variant: ModelVariant): string {
  return `openai/${variant === 'trained' ? training.id : training.baseModel.split('/').filter(Boolean).pop()}`;
}
