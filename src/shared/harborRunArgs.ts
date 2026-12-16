import type { RunRequest } from './runRequest';
import { TRAINING_AGENT } from './trainingAgent.ts';

export function harborRunArgs(request: RunRequest, jobName: string): string[] {
  const args = ['run'];
  if (request.mode === 'dataset') {
    args.push('-d', request.dataset);
  } else {
    args.push('-p', request.path);
  }
  if (request.taskLimit != null && request.taskLimit > 0) args.push('-l', String(request.taskLimit));
  if (request.attempts > 1) args.push('-k', String(request.attempts));
  args.push('-n', String(Math.max(1, request.concurrency)), '-a', request.agent);
  if (request.model) args.push('-m', request.model);
  if (request.apiBase) args.push('--ak', `api_base=${request.apiBase}`);
  const modelInfo = request.modelInfo.trim();
  if (modelInfo) args.push('--ak', `model_info=${modelInfo}`);
  // Keeps the exact conversation next to the readable log, so the run can train a model later.
  if (request.agent === TRAINING_AGENT) args.push('--ak', 'store_all_messages=true');
  args.push('--jobs-dir', request.jobsDir, '--job-name', jobName, '--quiet');
  return args;
}
