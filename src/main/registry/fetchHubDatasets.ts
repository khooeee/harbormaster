import { net } from 'electron';
import { parseHubDatasets } from '../../shared/parseHubDatasets';
import type { RegistryDataset } from '../../shared/registryDataset';

// The endpoint and public client key that ship with the Harbor CLI, which has no command to list Hub datasets.
const HUB_URL = 'https://ofhuhcpkvzjlejydnvyd.supabase.co/rest/v1/dataset_version_tag';
const HUB_PUBLIC_KEY = 'sb_publishable_Z-vuQbpvpG-PStjbh4yE0Q_e-d3MTIH';
/** The Hub returns at most this many rows per request. */
const PAGE_SIZE = 1000;
const TIMEOUT_MS = 20_000;

const QUERY = {
  tag: 'eq.latest',
  'package.type': 'eq.dataset',
  'package.is_temporary': 'is.false',
  select:
    'package:package_id!inner(name,org:org_id(name)),' +
    'version:dataset_version_id(description,published_at,yanked_at,tasks:dataset_version_task(count))',
  order: 'id',
  limit: String(PAGE_SIZE),
};

/** Every public dataset on Harbor Hub. Works without signing in. */
export async function fetchHubDatasets(): Promise<RegistryDataset[]> {
  const datasets: RegistryDataset[] = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const url = `${HUB_URL}?${new URLSearchParams({ ...QUERY, offset: String(offset) })}`;
    const response = await net.fetch(url, {
      headers: { apikey: HUB_PUBLIC_KEY },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`Harbor Hub returned HTTP ${response.status}.`);
    const rows: unknown = await response.json();
    datasets.push(...parseHubDatasets(rows));
    if ((rows as unknown[]).length < PAGE_SIZE) return datasets;
  }
}
