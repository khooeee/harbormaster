/** Examples learned from before each change to the model. */
export const EXAMPLES_PER_UPDATE = 4;

/** Both Unsloth trainers report progress in optimizer updates. */
export function trainingSteps(examples: number, passes: number): number {
  return Math.max(1, Math.ceil((examples * passes) / EXAMPLES_PER_UPDATE));
}
