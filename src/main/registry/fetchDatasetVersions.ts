import type { DatasetVersion } from '../../shared/datasetVersion';
import { parseHubVersions } from '../../shared/parseHubVersions';
import { parseLegacyVersions } from '../../shared/parseLegacyVersions';
import { queryRegistry } from './queryRegistry';

/** Published versions of a registry dataset, newest first. Empty when the registry does not have it. */
export async function fetchDatasetVersions(dataset: string): Promise<DatasetVersion[]> {
  const [org, name] = dataset.split('/');
  if (!name) {
    return parseLegacyVersions(await queryRegistry('legacy', 'dataset', { select: 'version', name: `eq.${dataset}` }));
  }
  return parseHubVersions(await queryRegistry('hub', 'dataset_version', {
    select:
      'revision,published_at,yanked_at,content_hash,tags:dataset_version_tag(tag),tasks:dataset_version_task(count),' +
      'package:package_id!inner(org:org_id!inner(name))',
    'package.type': 'eq.dataset',
    'package.name': `eq.${name}`,
    'package.org.name': `eq.${org}`,
    order: 'revision.desc',
  }));
}
