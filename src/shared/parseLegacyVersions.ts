import type { DatasetVersion } from './datasetVersion';

/** Versions of one dataset in Harbor's legacy registry, highest first. */
export function parseLegacyVersions(rows: unknown): DatasetVersion[] {
  if (!Array.isArray(rows)) throw new Error('The Harbor registry returned an unexpected version list.');
  return (rows as ({ version?: string } | null)[])
    .flatMap((row) => row?.version ?? [])
    .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
    .map((ref) => ({ ref, tags: [], publishedAt: null, contentHash: null }));
}
