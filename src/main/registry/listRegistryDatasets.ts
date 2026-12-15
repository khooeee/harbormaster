import type { RegistryDataset } from '../../shared/registryDataset';
import { fetchHubDatasets } from './fetchHubDatasets';

let cached: Promise<RegistryDataset[]> | null = null;

/** Registry datasets, fetched once per app session unless `refresh` is set or the last fetch failed. */
export function listRegistryDatasets(refresh: boolean): Promise<RegistryDataset[]> {
  if (cached && !refresh) return cached;
  const request = fetchHubDatasets();
  cached = request;
  request.catch(() => {
    if (cached === request) cached = null;
  });
  return request;
}
