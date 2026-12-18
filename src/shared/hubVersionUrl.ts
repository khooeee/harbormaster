import type { DatasetVersion } from './datasetVersion';

const HUB_DATASETS_URL = 'https://hub.harborframework.com/datasets';

/**
 * Harbor Hub page for the exact version a run used, or null when there is none.
 * Runs record a content digest, but Hub pages are addressed by revision number.
 */
export function hubVersionUrl(name: string | null, recorded: string | null, versions: DatasetVersion[]): string | null {
  const [org, dataset, ...rest] = name?.split('/') ?? [];
  if (!org || !dataset || rest.length > 0 || !recorded) return null;
  const hash = recorded.startsWith('sha256:') ? recorded.slice(7) : null;
  const version = versions.find((candidate) =>
    hash ? candidate.contentHash === hash : candidate.ref === recorded || candidate.tags.includes(recorded));
  if (!version) return null;
  return `${HUB_DATASETS_URL}/${encodeURIComponent(org)}/${encodeURIComponent(dataset)}/${encodeURIComponent(version.ref)}`;
}
