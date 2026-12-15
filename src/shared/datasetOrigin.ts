import type { DatasetGroup } from './datasetGroup.ts';
import type { DatasetSource } from './datasetSource.ts';

/** Where a dataset group's tasks come from. */
export type DatasetOrigin = 'local' | 'path' | 'registry' | 'unknown';

export interface DatasetOriginInfo {
  origin: DatasetOrigin;
  /** The newest source a run recorded. Null for scanned local datasets. */
  source: DatasetSource | null;
}

/** Newest source any saved job or live run recorded. */
function recordedSource(group: DatasetGroup): DatasetSource | null {
  for (const job of group.jobs) {
    if (job.source.path || job.source.name) return job.source;
  }
  for (const run of group.runs) {
    const source = run.source;
    if (source && (source.path || source.name)) return source;
  }
  return null;
}

/** Saved configs sometimes put the folder in `name` instead of `path`. */
function isFilesystemPath(name: string): boolean {
  return name.startsWith('/') || name.startsWith('~') || name.startsWith('.') || /^[a-zA-Z]:[\\/]/.test(name);
}

/** Classifies a group: scanned local files, an unscanned local path, a registry dataset, or unknown. */
export function datasetOrigin(group: DatasetGroup): DatasetOriginInfo {
  if (group.dataset) return { origin: 'local', source: null };
  const source = recordedSource(group);
  if (!source) return { origin: 'unknown', source: null };
  if (source.path || (source.name && isFilesystemPath(source.name))) return { origin: 'path', source };
  return { origin: 'registry', source };
}
