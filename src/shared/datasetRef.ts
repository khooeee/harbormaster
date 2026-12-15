import type { DatasetSource } from './datasetSource';

/** Reference to pass to `harbor run -d`. Content digests are dropped so a new run gets the latest. */
export function datasetRef({ name, version }: DatasetSource): string | null {
  if (!name) return null;
  return version && !version.startsWith('sha256:') ? `${name}@${version}` : name;
}
