import path from 'node:path';
import { deriveTrialStatus } from '../../shared/deriveTrialStatus';
import type { TrialStatus } from '../../shared/trialStatus';
import type { TrialSummary } from '../../shared/trialSummary';
import { readJsonFile } from './jsonFile';
import type { HarborTrialResult } from './jobJson';
import { num, record, text } from './unknown';

// Runs that can train a model keep their whole conversation in this file.
const MAX_RESULT_CHARS = 64_000_000;

function rewardFrom(result: HarborTrialResult | null): number | null {
  const rewards = record(result?.verifier_result?.rewards);
  if (!rewards) return null;
  for (const value of Object.values(rewards)) {
    const reward = num(value);
    if (reward != null) return reward;
  }
  return null;
}

function durationMs(startedAt: string | null, finishedAt: string | null): number | null {
  if (!startedAt || !finishedAt) return null;
  const start = Date.parse(startedAt);
  const end = Date.parse(finishedAt);
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return null;
  return end - start;
}

export async function summarizeTrialDir(trialPath: string): Promise<TrialSummary> {
  const result = await readJsonFile<HarborTrialResult>(path.join(trialPath, 'result.json'), MAX_RESULT_CHARS);
  const taskName = text(result?.task_name) ?? path.basename(trialPath).split('__')[0] ?? path.basename(trialPath);
  const name = text(result?.trial_name) ?? path.basename(trialPath);
  const exceptionType = text(result?.exception_info?.exception_type);
  const reward = rewardFrom(result);
  const finishedAt = text(result?.finished_at);
  const startedAt = text(result?.started_at);

  let status: TrialStatus = 'pending';
  if (result) {
    status = deriveTrialStatus({ exceptionType, reward, finished: Boolean(finishedAt) });
  } else {
    status = 'running';
  }

  return {
    name,
    taskName,
    path: trialPath,
    status,
    reward,
    exception: exceptionType,
    startedAt,
    finishedAt,
    durationMs: durationMs(startedAt, finishedAt),
    inputTokens: num(result?.agent_result?.n_input_tokens),
    outputTokens: num(result?.agent_result?.n_output_tokens),
    episodes: num(result?.agent_result?.metadata?.n_episodes),
  };
}
