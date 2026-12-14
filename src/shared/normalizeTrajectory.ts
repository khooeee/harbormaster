import type { TrajectoryStep } from './trajectoryStep';

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function text(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value == null) return '';
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function numberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export function normalizeTrajectory(input: unknown): TrajectoryStep[] {
  const root = record(input);
  if (!root) return [];
  return list(root.steps).map((raw, index) => {
    const step = record(raw) ?? {};
    const commands = list(step.tool_calls).flatMap((call) => {
      const tool = record(call);
      const args = record(tool?.arguments);
      const keystrokes = typeof args?.keystrokes === 'string' ? args.keystrokes : null;
      const command = typeof args?.command === 'string' ? `${args.command}\n` : null;
      const value = keystrokes ?? command;
      if (!value) return [];
      return [{ keystrokes: value, duration: numberOrNull(args?.duration) }];
    });
    const observations = list(record(step.observation)?.results).map((result) => {
      const content = record(result)?.content;
      return typeof content === 'string' ? content : text(content);
    }).filter(Boolean);
    const metrics = record(step.metrics);
    return {
      id: numberOrNull(step.step_id) ?? index + 1,
      timestamp: typeof step.timestamp === 'string' ? step.timestamp : null,
      source: typeof step.source === 'string' ? step.source : 'unknown',
      message: text(step.message),
      reasoning: typeof step.reasoning_content === 'string' ? step.reasoning_content : null,
      commands,
      observations,
      metrics: metrics ? {
        promptTokens: numberOrNull(metrics.prompt_tokens),
        completionTokens: numberOrNull(metrics.completion_tokens),
        cachedTokens: numberOrNull(metrics.cached_tokens),
      } : null,
    };
  });
}
