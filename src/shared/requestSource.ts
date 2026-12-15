import type { DatasetSource } from './datasetSource';
import type { RunRequest } from './runRequest';

export function requestSource(request: Pick<RunRequest, 'mode' | 'dataset' | 'path'>): DatasetSource {
  if (request.mode === 'path') return { name: null, version: null, path: request.path };
  const [name, version] = request.dataset.split('@');
  return { name: name || null, version: version || null, path: null };
}
