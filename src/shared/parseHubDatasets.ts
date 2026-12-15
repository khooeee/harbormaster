import type { RegistryDataset } from './registryDataset';

interface HubRow {
  package?: { name?: string; org?: { name?: string } | null } | null;
  version?: {
    description?: string | null;
    published_at?: string;
    yanked_at?: string | null;
    tasks?: { count?: number }[];
  } | null;
}

/** Runnable datasets from Harbor Hub's `latest` tags. Skips withdrawn and empty datasets. */
export function parseHubDatasets(rows: unknown): RegistryDataset[] {
  if (!Array.isArray(rows)) throw new Error('Harbor Hub returned an unexpected dataset list.');
  return (rows as (HubRow | null)[]).flatMap((row) => {
    const org = row?.package?.org?.name;
    const name = row?.package?.name;
    const version = row?.version;
    const taskCount = version?.tasks?.[0]?.count ?? 0;
    if (!org || !name || !version || version.yanked_at || taskCount === 0) return [];
    return [{
      name: `${org}/${name}`,
      description: version.description?.trim() ?? '',
      taskCount,
      publishedAt: version.published_at ?? '',
    }];
  });
}
