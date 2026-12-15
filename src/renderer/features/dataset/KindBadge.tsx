import type { DatasetSummary } from '../../../shared/dataset';

export function KindBadge({ dataset }: { dataset: DatasetSummary }) {
  const noManifest = dataset.kind === 'dataset' && dataset.manifestPath == null;
  return (
    <span className="badge" title={noManifest ? 'Folder of tasks without a dataset.toml' : undefined}>
      {dataset.kind}{noManifest ? ' · no dataset.toml' : ''}
    </span>
  );
}
