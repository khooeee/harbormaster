import type { InitBenchmarkRequest, PublishBenchmarkRequest } from './benchmark';

export function harborInitArgs(request: InitBenchmarkRequest): string[] {
  const args = ['init', request.name, request.kind === 'dataset' ? '--dataset' : '--task'];
  if (request.description.trim()) args.push('--description', request.description.trim());
  if (request.kind === 'dataset') {
    if (request.withMetric) args.push('--with-metric');
  } else {
    if (request.steps != null && request.steps > 0) args.push('--steps', String(request.steps));
    if (request.noPytest) args.push('--no-pytest');
    if (request.noSolution) args.push('--no-solution');
  }
  args.push('--output-dir', request.location);
  return args;
}

export function harborAddArgs(datasetDir: string, taskPaths: string[]): string[] {
  return ['add', ...taskPaths, '--to', datasetDir];
}

export function harborRemoveArgs(datasetDir: string, taskRef: string): string[] {
  return ['remove', taskRef, '--from', datasetDir];
}

export function harborSyncArgs(datasetDir: string, upgrade: boolean): string[] {
  const args = ['sync', datasetDir];
  if (upgrade) args.push('--upgrade');
  return args;
}

export function harborCheckArgs(taskPath: string): string[] {
  return ['task', 'check', taskPath];
}

export function harborPublishArgs(request: PublishBenchmarkRequest): string[] {
  const args = ['publish', ...request.paths];
  for (const tag of request.tags) {
    const trimmed = tag.trim();
    if (trimmed) args.push('--tag', trimmed);
  }
  args.push(request.visibility === 'public' ? '--public' : '--private');
  return args;
}
