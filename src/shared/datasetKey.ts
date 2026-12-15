import type { DatasetSummary } from './dataset';
import type { DatasetSource } from './datasetSource';
import { datasetSlug } from './datasetSlug.ts';
import { isInside } from './isInside.ts';
import { jobsFolder } from './jobsFolder.ts';
import { localDatasetKey } from './localDatasetKey.ts';

/** Key of the dataset a run belongs to: its local path, then its registry name, then its jobs folder. */
export function datasetKey(source: DatasetSource | null, jobsDir: string, datasets: DatasetSummary[]): string {
  const path = source?.path;
  const name = source?.name;
  const local =
    (path ? datasets.find((dataset) => isInside(path, dataset.path)) : undefined) ??
    (name ? datasets.find((dataset) => dataset.name === name) : undefined);
  return local ? localDatasetKey(local, datasets) : datasetSlug(name ?? jobsFolder(jobsDir));
}
