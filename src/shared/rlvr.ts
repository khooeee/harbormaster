import { splitByTask } from './splitByTask.ts';

export const RLVR_ATTEMPTS = 4;
export const RLVR_STEPS = 20;
export const RLVR_MAX_TURNS = 8;
export const RLVR_MAX_TOKENS = 4096;
/** The model server for one RLVR run. Chat and tests use another port. */
export const RLVR_PORT = 9941;

export interface RlvrOptions {
  runPath: string;
  attempts: number;
  steps: number;
  maxTurns: number;
  maxTokens: number;
  startFrom: string | null;
}

/** What the worker reads from `rlvr.json`. */
export interface RlvrConfig {
  baseModel: string;
  adapter: string | null;
  steps: number;
  attempts: number;
  maxTurns: number;
  maxTokens: number;
  datasetPath: string;
  trainTasks: string[];
  heldTasks: string[];
  evalEvery: number;
  port: number;
}

/** Same held-back share as supervised training, applied to task names. */
export function rlvrTaskSplit(names: string[]): { train: string[]; heldBack: string[] } | null {
  const split = splitByTask([...new Set(names)].sort().map((task) => ({ task })));
  if (!split) return null;
  return {
    train: split.train.map((item) => item.task),
    heldBack: split.heldBack.map((item) => item.task),
  };
}

/** About ten measurements across the run, and at least once. */
export function rlvrEvalEvery(steps: number): number {
  return Math.max(1, Math.round(steps / 10));
}

export function rlvrProblem(options: RlvrOptions): string | null {
  if (!options.runPath.trim()) return 'Choose a dataset.';
  if (!Number.isSafeInteger(options.attempts) || options.attempts < 2 || options.attempts > 8) {
    return 'Attempts per task must be from 2 to 8.';
  }
  if (!Number.isSafeInteger(options.steps) || options.steps < 1 || options.steps > 10_000) {
    return 'Steps must be from 1 to 10000.';
  }
  if (!Number.isSafeInteger(options.maxTurns) || options.maxTurns < 1 || options.maxTurns > 100) {
    return 'Agent turns must be from 1 to 100.';
  }
  if (!Number.isSafeInteger(options.maxTokens) || options.maxTokens < 256 || options.maxTokens > 32_768) {
    return 'The longest reply must be from 256 to 32768 tokens.';
  }
  return null;
}

export function rlvrConfig(
  baseModel: string,
  options: RlvrOptions,
  tasks: { train: string[]; heldBack: string[] },
  paths: { datasetPath: string; adapter: string | null },
): RlvrConfig {
  return {
    baseModel,
    adapter: paths.adapter,
    steps: options.steps,
    attempts: options.attempts,
    maxTurns: options.maxTurns,
    maxTokens: options.maxTokens,
    datasetPath: paths.datasetPath,
    trainTasks: tasks.train,
    heldTasks: tasks.heldBack,
    evalEvery: rlvrEvalEvery(options.steps),
    port: RLVR_PORT,
  };
}
