import type { DatasetVersion } from './datasetVersion';

interface HubVersionRow {
  revision?: number;
  published_at?: string;
  content_hash?: string | null;
  yanked_at?: string | null;
  tags?: { tag?: string }[];
  tasks?: { count?: number }[];
}

/** Runnable versions of one Harbor Hub dataset, in the order given. Skips withdrawn and empty versions. */
export function parseHubVersions(rows: unknown): DatasetVersion[] {
  if (!Array.isArray(rows)) throw new Error('Harbor Hub returned an unexpected version list.');
  return (rows as (HubVersionRow | null)[]).flatMap((row) => {
    if (!row?.revision || !row.published_at || row.yanked_at || !row.tasks?.[0]?.count) return [];
    return [{
      ref: String(row.revision),
      tags: (row.tags ?? []).flatMap(({ tag }) => tag ?? []),
      publishedAt: row.published_at,
      contentHash: row.content_hash ?? null,
    }];
  });
}
