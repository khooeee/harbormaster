import { RegistryBrowser } from './RegistryBrowser';
import { useRegistryDatasets } from './useRegistryDatasets';

/** Chooses a registry dataset: the browser until one is picked, then a summary of it. */
export function RegistryPicker({ value, onChange }: { value: string; onChange: (dataset: string) => void }) {
  const { datasets, loading, failed, refresh } = useRegistryDatasets();

  if (!value) {
    return <RegistryBrowser datasets={datasets} loading={loading} failed={failed} onRefresh={refresh} onPick={onChange} />;
  }

  const picked = datasets.find((dataset) => dataset.name === value);
  return (
    <div className="registry-picked">
      <div>
        <strong>{value}</strong>
        {picked && <span className="muted"> · {picked.taskCount.toLocaleString()} {picked.taskCount === 1 ? 'task' : 'tasks'}</span>}
        {picked?.description && <p className="muted">{picked.description}</p>}
      </div>
      <button onClick={() => onChange('')}>Change</button>
    </div>
  );
}
