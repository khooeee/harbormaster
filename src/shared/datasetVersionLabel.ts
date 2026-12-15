import type { DatasetVersion } from './datasetVersion';
import { formatDate } from './formatDate.ts';

/** `r4 · v1.2 · Dec 3, 2026` for a Hub revision, or just `1.0` for a legacy registry version. */
export function datasetVersionLabel({ ref, tags, publishedAt }: DatasetVersion): string {
  return publishedAt ? [`r${ref}`, ...tags, formatDate(publishedAt)].join(' · ') : ref;
}
