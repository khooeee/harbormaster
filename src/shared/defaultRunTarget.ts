import type { DatasetGroup } from './datasetGroup';
import type { RunRequest } from './runRequest';
import { datasetRef } from './datasetRef.ts';

/** What a new run of this dataset should point at: local tasks first, then whatever it last ran. */
export function defaultRunTarget(group: DatasetGroup | null): Pick<RunRequest, 'mode' | 'dataset' | 'path'> {
  if (group?.dataset?.runPath) return { mode: 'path', dataset: '', path: group.dataset.runPath };
  const source = group?.jobs[0]?.source ?? group?.runs[0]?.source;
  if (source?.path && !source.name) return { mode: 'path', dataset: '', path: source.path };
  return { mode: 'dataset', dataset: (source && datasetRef(source)) ?? group?.dataset?.name ?? '', path: '' };
}
