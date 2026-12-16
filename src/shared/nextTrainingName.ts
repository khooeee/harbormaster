/** The first unused name in `my-model-v1`, `my-model-v2`, and so on. */
export function nextTrainingName(used: string[]): string {
  let version = 1;
  while (used.includes(`my-model-v${version}`)) version += 1;
  return `my-model-v${version}`;
}
