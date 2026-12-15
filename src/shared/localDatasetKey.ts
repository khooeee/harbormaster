import type { DatasetSummary } from './dataset';
import { datasetSlug } from './datasetSlug.ts';

function folderSlug(dataset: DatasetSummary): string {
  return datasetSlug(dataset.path.split('/').filter(Boolean).pop() ?? dataset.path);
}

/** Folder slug, or the full path when an earlier dataset already has that slug. */
export function localDatasetKey(dataset: DatasetSummary, datasets: DatasetSummary[]): string {
  const slug = folderSlug(dataset);
  const first = datasets.find((candidate) => folderSlug(candidate) === slug);
  return !first || first.path === dataset.path ? slug : dataset.path;
}
