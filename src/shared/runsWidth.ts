export const RUNS_MIN_WIDTH = 200;
export const RUNS_MAX_WIDTH = 560;
export const RUNS_DEFAULT_WIDTH = 300;

export function clampRunsWidth(width: number): number {
  if (!Number.isFinite(width)) return RUNS_DEFAULT_WIDTH;
  return Math.min(RUNS_MAX_WIDTH, Math.max(RUNS_MIN_WIDTH, Math.round(width)));
}
