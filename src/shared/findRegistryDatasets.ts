import type { RegistryDataset } from './registryDataset';

export type RegistrySort = 'name' | 'tasks' | 'published';

const COMPARE: Record<RegistrySort, (a: RegistryDataset, b: RegistryDataset) => number> = {
  name: () => 0,
  tasks: (a, b) => b.taskCount - a.taskCount,
  published: (a, b) => b.publishedAt.localeCompare(a.publishedAt),
};

/** Drops punctuation so `swebench` finds `swe-bench`. Keeps spaces so words do not run together. */
function normalize(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\p{N}\s]+/gu, '');
}

/**
 * Datasets whose name or description has every word of the query, with name matches first.
 * Within that, sorted A–Z, largest first, or newest first.
 */
export function findRegistryDatasets(datasets: RegistryDataset[], query: string, sort: RegistrySort): RegistryDataset[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  const hasWords = (text: string) => {
    const normalized = normalize(text);
    return words.every((word) => normalized.includes(word));
  };
  const sorted = datasets
    .filter((dataset) => hasWords(`${dataset.name} ${dataset.description}`))
    .sort((a, b) => COMPARE[sort](a, b) || a.name.localeCompare(b.name));
  const { named = [], mentioned = [] } = Object.groupBy(sorted, (dataset) => (hasWords(dataset.name) ? 'named' : 'mentioned'));
  return [...named, ...mentioned];
}
