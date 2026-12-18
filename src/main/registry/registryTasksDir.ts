import path from 'node:path';
import { datasetSlug } from '../../shared/datasetSlug';
import { registryTasksRoot } from '../paths';

/** Where a registry dataset's tasks are downloaded. Harbor puts them in a subfolder named after the dataset. */
export function registryTasksDir(dataset: string): string {
  return path.join(registryTasksRoot(), datasetSlug(dataset));
}
