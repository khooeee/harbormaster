import { useCallback, useEffect, useState } from 'react';
import type { AppPaths } from '../../../shared/appPaths';
import type { CliResult, DatasetDetail, DatasetKind, DatasetSummary, InitRequest } from '../../../shared/dataset';
import type { RunState } from '../../../shared/runState';
import { RunStatusCard } from '../run/RunStatusCard';
import { DatasetDetail as DatasetDetailView } from './DatasetDetail';
import { CliResultView } from './CliResultView';
import { InitForm } from './InitForm';
import { KindBadge } from './KindBadge';

export function DatasetPanel({
  runs,
  onClose,
  onStop,
}: {
  runs: RunState[];
  onClose: () => void;
  onStop: (id: string) => Promise<void>;
}) {
  const [paths, setPaths] = useState<AppPaths | null>(null);
  const [datasets, setDatasets] = useState<DatasetSummary[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [detail, setDetail] = useState<DatasetDetail | null>(null);
  const [formKind, setFormKind] = useState<DatasetKind | null>(null);
  const [lastResult, setLastResult] = useState<CliResult | null>(null);

  const loadDetail = useCallback(async (path: string | null) => {
    setDetail(path ? await window.harbor.getDataset(path) : null);
  }, []);

  const refresh = useCallback(async (preferred?: string | null) => {
    const next = await window.harbor.listDatasets();
    setDatasets(next);
    const target = preferred !== undefined
      ? preferred
      : selected && next.some((dataset) => dataset.path === selected)
        ? selected
        : next[0]?.path ?? null;
    setSelected(target);
    await loadDetail(target);
  }, [selected, loadDetail]);

  useEffect(() => {
    void window.harbor.getPaths().then(setPaths);
    void refresh();
    // Mount-only initial load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const select = useCallback((path: string) => {
    setSelected(path);
    void loadDetail(path);
  }, [loadDetail]);

  const submitInit = useCallback(async (request: InitRequest): Promise<CliResult> => {
    const result = await window.harbor.init(request);
    setLastResult(result);
    if (result.ok) {
      setFormKind(null);
      const created = request.kind === 'dataset' ? request.location : `${request.location}/${request.name.split('/').pop()}`;
      await refresh(created);
    }
    return result;
  }, [refresh]);

  const cliRuns = runs.filter((run) => run.kind === 'cli').slice(0, 5);

  return (
    <div className="run-panel dataset-panel">
      <header className="run-header">
        <h2>Datasets</h2>
        <div className="form-actions">
          <button onClick={() => setFormKind('dataset')}>New dataset</button>
          <button onClick={() => setFormKind('task')}>New task</button>
          <button onClick={onClose}>Close</button>
        </div>
      </header>

      {formKind && paths && (
        <InitForm
          key={formKind}
          kind={formKind}
          datasetsRoot={paths.datasetsRoot}
          onSubmit={submitInit}
          onCancel={() => setFormKind(null)}
        />
      )}

      <div className="dataset-layout">
        <div className="dataset-list">
          {datasets.length === 0 && <p className="muted">No datasets or tasks found under intro/ or datasets/.</p>}
          {datasets.map((dataset) => (
            <button
              key={dataset.path}
              className={`job-item ${dataset.path === selected ? 'selected' : ''}`}
              onClick={() => select(dataset.path)}
            >
              <span className="job-item-top">
                <strong>{dataset.name}</strong>
                <KindBadge dataset={dataset} />
              </span>
              <span className="job-item-meta">{dataset.taskCount} task{dataset.taskCount === 1 ? '' : 's'} · {dataset.path}</span>
            </button>
          ))}
        </div>
        <div className="dataset-detail">
          {detail ? (
            <DatasetDetailView
              detail={detail}
              runs={runs}
              onResult={setLastResult}
              onChanged={refresh}
              onStop={onStop}
            />
          ) : (
            <p className="muted">Select a dataset.</p>
          )}
        </div>
      </div>

      {lastResult && <CliResultView result={lastResult} onDismiss={() => setLastResult(null)} />}

      {cliRuns.length > 0 && (
        <section className="recent-runs">
          <h3>CLI runs</h3>
          {cliRuns.map((run) => <RunStatusCard key={run.id} run={run} onStop={onStop} />)}
        </section>
      )}
    </div>
  );
}
