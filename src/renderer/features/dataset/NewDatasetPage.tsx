import { useEffect, useState } from 'react';
import type { CliResult, DatasetSummary, InitRequest } from '../../../shared/dataset';
import { localDatasetKey } from '../../../shared/localDatasetKey';
import { CliResultView } from './CliResultView';
import { InitForm } from './InitForm';

export function NewDatasetPage({
  onCreated,
  onOpen,
  onClose,
}: {
  onCreated: () => Promise<{ datasets: DatasetSummary[] }>;
  onOpen: (key: string) => void;
  onClose: () => void;
}) {
  const [datasetsRoot, setDatasetsRoot] = useState<string | null>(null);
  const [result, setResult] = useState<CliResult | null>(null);

  useEffect(() => {
    void window.harbor.getPaths().then((paths) => setDatasetsRoot(paths.datasetsRoot));
  }, []);

  const submit = async (request: InitRequest) => {
    const next = await window.harbor.init(request);
    setResult(next);
    if (!next.ok) return;
    const { datasets } = await onCreated();
    // A dataset created outside the folders the app scans has no page to open.
    const created = datasets.find((dataset) => dataset.path === request.location);
    if (created) onOpen(localDatasetKey(created, datasets));
  };

  return (
    <div className="run-panel">
      <header className="run-header">
        <h2>New dataset</h2>
      </header>
      {datasetsRoot && <InitForm kind="dataset" parentDir={datasetsRoot} onSubmit={submit} onCancel={onClose} />}
      {result && <CliResultView result={result} onDismiss={() => setResult(null)} />}
    </div>
  );
}
