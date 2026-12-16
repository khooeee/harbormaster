const HELD_BACK_SHARE = 0.1;

/**
 * Holds back every example of about a tenth of the tasks, so progress is checked on tasks the model
 * never trains on. Null when there are too few tasks to hold one back.
 */
export function splitByTask<T extends { task: string }>(items: T[]): { train: T[]; heldBack: T[] } | null {
  const tasks = [...new Set(items.map((item) => item.task))].sort();
  if (tasks.length < 2) return null;
  const count = Math.max(1, Math.round(tasks.length * HELD_BACK_SHARE));
  const chosen = new Set(Array.from({ length: count }, (_, index) => tasks[Math.floor(((index + 0.5) * tasks.length) / count)]));
  return {
    train: items.filter((item) => !chosen.has(item.task)),
    heldBack: items.filter((item) => chosen.has(item.task)),
  };
}
