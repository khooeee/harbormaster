/** Examples learned from before each change to the model. */
export const EXAMPLES_PER_UPDATE = 4;

/** Steps to train for, one example each, rounded up so the last change is not lost. */
export function trainingSteps(examples: number, passes: number): number {
  return Math.max(1, Math.ceil((examples * passes) / EXAMPLES_PER_UPDATE)) * EXAMPLES_PER_UPDATE;
}
