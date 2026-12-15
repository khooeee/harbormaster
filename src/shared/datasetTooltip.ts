import type { DatasetGroup } from './datasetGroup.ts';
import { datasetOrigin } from './datasetOrigin.ts';

/** Shortens long versions such as content digests for display. */
export function shortDatasetVersion(version: string | null): string | null {
  if (!version) return null;
  return version.length > 16 ? `${version.slice(0, 12)}…` : version;
}

function taskCount(count: number): string {
  return `${count} ${count === 1 ? 'task' : 'tasks'}`;
}

/** Lines for the sidebar's native tooltip: name, what kind of dataset it is, then where it lives. */
export function datasetTooltip(group: DatasetGroup): string {
  const { dataset } = group;
  const { origin, source } = datasetOrigin(group);
  const lines = [group.name];
  if (origin === 'local' && dataset) {
    lines.push(`Local dataset · ${taskCount(dataset.taskCount)}`);
    if (dataset.path) lines.push(dataset.path);
  } else if (origin === 'registry') {
    const version = shortDatasetVersion(source?.version ?? null);
    lines.push(`Registry dataset${version ? ` · version ${version}` : ''}`);
    if (source?.name && source.name !== group.name) lines.push(source.name);
  } else if (origin === 'path') {
    lines.push('Local dataset');
    const path = source?.path ?? source?.name;
    if (path) lines.push(`Run from ${path}`);
  } else {
    lines.push('Source unknown');
  }
  return lines.join('\n');
}
