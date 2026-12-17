import { EXAMPLES_PER_UPDATE } from './trainingSteps.ts';

// The trainer counts optimizer updates. Prior runs counted examples instead.
export function trainerArgs(baseModel: string, maxTokens: number, updates: number): string[] {
  // The base tokenizer can count more tokens than the one that made the run.
  return [baseModel, String(Math.ceil(maxTokens * 1.25)), String(updates), String(EXAMPLES_PER_UPDATE)];
}
