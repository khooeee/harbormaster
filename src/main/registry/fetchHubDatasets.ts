import { parseHubDatasets } from '../../shared/parseHubDatasets';
import type { RegistryDataset } from '../../shared/registryDataset';
import { queryRegistry } from './queryRegistry';

/** The Hub returns at most this many rows per request. */
const PAGE_SIZE = 1000;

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

/** Every public dataset on Harbor Hub. The Harbor CLI has no command to list them. */
export async function fetchHubDatasets(): Promise<RegistryDataset[]> {
  const datasets: RegistryDataset[] = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const rows = await queryRegistry('hub', 'dataset_version_tag', { ...QUERY, offset: String(offset) });
    datasets.push(...parseHubDatasets(rows));
    if ((rows as unknown[]).length < PAGE_SIZE) return datasets;
  }
}
