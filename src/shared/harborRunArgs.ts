import type { RunRequest } from './runRequest';

export function harborRunArgs(request: RunRequest, jobName: string): string[] {
  const args = ['run'];
  if (request.mode === 'dataset') {
    args.push('-d', request.dataset);
  } else {
    args.push('-p', request.path);
  }
  if (request.taskLimit != null && request.taskLimit > 0) args.push('-l', String(request.taskLimit));
  args.push('-n', String(Math.max(1, request.concurrency)), '-a', request.agent);
  if (request.model) args.push('-m', request.model);
  if (request.apiBase) args.push('--ak', `api_base=${request.apiBase}`);
  const modelInfo = request.modelInfo.trim();
  if (modelInfo) args.push('--ak', `model_info=${modelInfo}`);
  args.push('--jobs-dir', request.jobsDir, '--job-name', jobName, '--quiet');
  return args;
}
