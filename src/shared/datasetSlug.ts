export function datasetSlug(dataset: string): string {
  const name = dataset.split('@')[0] || 'custom';
  return name.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'custom';
}
