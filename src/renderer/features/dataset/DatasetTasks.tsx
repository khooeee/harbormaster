import { useCallback, useEffect, useState } from 'react';
import type { CliResult, DatasetDetail, DatasetSummary } from '../../../shared/dataset';
import { isInside } from '../../../shared/isInside';
import type { RunState } from '../../../shared/runState';
import { RunStatusCard } from '../run/RunStatusCard';
import { CliResultView } from './CliResultView';
import { InitForm } from './InitForm';
import { PublishForm } from './PublishForm';

export function DatasetTasks({
  dataset,
  runs,
  onChanged,
  onStop,
}: {
  dataset: DatasetSummary;
  runs: RunState[];
  onChanged: () => Promise<unknown>;
  onStop: (id: string) => Promise<void>;
}) {
  const [detail, setDetail] = useState<DatasetDetail | null>(null);
  const [openForm, setOpenForm] = useState<'task' | 'publish' | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<CliResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [upgrade, setUpgrade] = useState(false);

  const hasManifest = dataset.manifestPath != null;
  // `harbor init` adds a task to the manifest only when both are in the same folder.
  const newTaskDir = hasManifest ? dataset.path : dataset.runPath ?? dataset.path;
  const cliRuns = runs.filter((run) => run.kind === 'cli' && isInside(run.cwd, dataset.path)).slice(0, 5);

  const load = useCallback(async () => setDetail(await window.harbor.getDataset(dataset.path)), [dataset.path]);
  useEffect(() => void load(), [load]);

  const guard = async (key: string, fn: () => Promise<void>) => {
    setError(null);
    setBusy(key);
    try {
      await fn();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(null);
    }
  };

  const change = (key: string, fn: () => Promise<CliResult | null>) =>
    guard(key, async () => {
      const next = await fn();
      if (!next) return;
      setResult(next);
      if (!next.ok) return;
      setOpenForm(null);
      await Promise.all([load(), onChanged()]);
    });

  const addTasks = () =>
    change('add', async () => {
      const picked = await window.harbor.pickFolders(dataset.path);
      return picked?.length ? window.harbor.addDatasetTasks(dataset.path, picked) : null;
    });

  const toggleForm = (form: 'task' | 'publish') => setOpenForm((current) => (current === form ? null : form));

  return (
    <>
      <div className="form-actions">
        {dataset.kind === 'dataset' && <button disabled={busy != null} onClick={() => toggleForm('task')}>New task…</button>}
        {hasManifest && (
          <>
            <button disabled={busy != null} onClick={() => void addTasks()}>Add tasks…</button>
            <button disabled={busy != null} onClick={() => void change('sync', () => window.harbor.syncDataset(dataset.path, upgrade))}>Sync digests</button>
            <label className="checkbox"><input type="checkbox" checked={upgrade} onChange={(event) => setUpgrade(event.target.checked)} /> upgrade</label>
          </>
        )}
        <button disabled={busy != null} onClick={() => toggleForm('publish')}>Publish…</button>
      </div>

      {openForm === 'task' && (
        <InitForm
          kind="task"
          parentDir={newTaskDir}
          onSubmit={(request) => change('init', () => window.harbor.init(request))}
          onCancel={() => setOpenForm(null)}
        />
      )}
      {openForm === 'publish' && (
        <PublishForm
          busy={busy === 'publish'}
          onPublish={(options) => void guard('publish', async () => {
            await window.harbor.publish({ paths: [dataset.path], ...options });
            setOpenForm(null);
          })}
        />
      )}

      {error && <p className="error">{error}</p>}
      {result && <CliResultView result={result} onDismiss={() => setResult(null)} />}

      <section className="task-table dataset-tasks">
        <table>
          <thead>
            <tr><th>Task</th><th>Digest</th><th></th></tr>
          </thead>
          <tbody>
            {detail?.tasks.length === 0 && <tr><td colSpan={3} className="muted">No tasks yet.</td></tr>}
            {detail?.tasks.map((task) => (
              <tr key={`${task.name}-${task.digest ?? task.path}`}>
                <td>{task.name}</td>
                <td className="muted">{task.digest ? `${task.digest.slice(0, 19)}…` : task.path ? 'local' : '—'}</td>
                <td className="row-actions">
                  {task.path && <button onClick={() => void guard('check', async () => void (await window.harbor.checkTask(task.path!)))}>Check</button>}
                  {hasManifest && (
                    <button
                      disabled={busy != null}
                      onClick={() => void change(`remove-${task.name}`, () => window.harbor.removeDatasetTask(dataset.path, task.path ?? task.name))}
                    >
                      Remove
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {cliRuns.length > 0 && (
        <section className="recent-runs">
          <h3>CLI runs</h3>
          {cliRuns.map((run) => <RunStatusCard key={run.id} run={run} onStop={onStop} />)}
        </section>
      )}
    </>
  );
}
