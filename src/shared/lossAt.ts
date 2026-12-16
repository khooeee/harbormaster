import type { LossPoint } from './lossPoint';

/** The latest loss measured at or before a step. */
export function lossAt(points: LossPoint[], step: number): number | null {
  return points.findLast((point) => point.step <= step)?.loss ?? null;
}
