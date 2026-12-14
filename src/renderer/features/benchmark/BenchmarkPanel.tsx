import { useCallback, useEffect, useState } from 'react';
import type { AppPaths } from '../../../shared/appPaths';
import type { BenchmarkDetail, BenchmarkSummary, CliResult, InitBenchmarkRequest } from '../../../shared/benchmark';
import type { RunState } from '../../../shared/runState';
import { RunStatusCard } from '../run/RunStatusCard';
import { BenchmarkDetail as BenchmarkDetailView } from './BenchmarkDetail';
import { CliResultView } from './CliResultView';
import { NewBenchmarkForm } from './NewBenchmarkForm';

export function BenchmarkPanel({
  runs,
  onClose,
  onStop,
}: {
  runs: RunState[];
  onClose: () => void;
  onStop: (id: string) => Promise<void>;
}) {
  const [paths, setPaths] = useState<AppPaths | null>(null);
  const [benchmarks, setBenchmarks] = useState<BenchmarkSummary[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [detail, setDetail] = useState<BenchmarkDetail | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [lastResult, setLastResult] = useState<CliResult | null>(null);

  const loadDetail = useCallback(async (path: string | null) => {
    setDetail(path ? await window.harbor.getBenchmark(path) : null);
  }, []);

  const refresh = useCallback(async (preferred?: string | null) => {
    const next = await window.harbor.listBenchmarks();
    setBenchmarks(next);
    const target = preferred !== undefined
      ? preferred
      : selected && next.some((benchmark) => benchmark.path === selected)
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

  const submitInit = useCallback(async (request: InitBenchmarkRequest): Promise<CliResult> => {
    const result = await window.harbor.initBenchmark(request);
    setLastResult(result);
    if (result.ok) {
      setShowForm(false);
      const created = request.kind === 'dataset' ? request.location : `${request.location}/${request.name.split('/').pop()}`;
      await refresh(created);
    }
    return result;
  }, [refresh]);

  const cliRuns = runs.filter((run) => run.kind === 'cli').slice(0, 5);

  return (
    <div className="run-panel benchmark-panel">
      <header className="run-header">
        <h2>Benchmarks</h2>
        <div className="form-actions">
          <button onClick={() => setShowForm((value) => !value)}>{showForm ? 'Cancel' : 'New benchmark'}</button>
          <button onClick={onClose}>Close</button>
        </div>
      </header>

      {showForm && paths && (
        <NewBenchmarkForm
          benchmarksRoot={paths.benchmarksRoot}
          onSubmit={submitInit}
          onCancel={() => setShowForm(false)}
        />
      )}

      <div className="benchmark-layout">
        <div className="benchmark-list">
          {benchmarks.length === 0 && <p className="muted">No benchmarks found under intro/ or benchmarks/.</p>}
          {benchmarks.map((benchmark) => (
            <button
              key={benchmark.path}
              className={`job-item ${benchmark.path === selected ? 'selected' : ''}`}
              onClick={() => select(benchmark.path)}
            >
              <span className="job-item-top">
                <strong>{benchmark.name}</strong>
                <span className="badge">{benchmark.kind}</span>
              </span>
              <span className="job-item-meta">{benchmark.taskCount} task{benchmark.taskCount === 1 ? '' : 's'} · {benchmark.path}</span>
            </button>
          ))}
        </div>
        <div className="benchmark-detail">
          {detail ? (
            <BenchmarkDetailView
              detail={detail}
              runs={runs}
              onResult={setLastResult}
              onChanged={refresh}
              onStop={onStop}
            />
          ) : (
            <p className="muted">Select a benchmark.</p>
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
