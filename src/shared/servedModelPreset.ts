import type { RunPreset } from './runPreset';
import { SERVED_MODEL_API_BASE, SERVED_MODEL_MAX_OUTPUT, type ServedModel } from './servedModel.ts';
import { TRAINING_AGENT } from './trainingAgent.ts';

/** New run settings that test a model Skipper is running, with the agent it trained with. */
export function servedModelPreset(served: ServedModel): RunPreset {
  return {
    agent: TRAINING_AGENT,
    model: served.model,
    apiBase: SERVED_MODEL_API_BASE,
    modelInfo: JSON.stringify({
      max_input_tokens: 32768,
      max_output_tokens: SERVED_MODEL_MAX_OUTPUT,
      input_cost_per_token: 0,
      output_cost_per_token: 0,
    }),
  };
}
