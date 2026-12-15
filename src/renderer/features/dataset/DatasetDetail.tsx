import { useState } from 'react';
import type { DatasetDetail as DatasetDetailData, CliResult } from '../../../shared/dataset';
import type { RunState } from '../../../shared/runState';
import { RunStatusCard } from '../run/RunStatusCard';
import { KindBadge } from './KindBadge';

export function DatasetDetail({
  detail,
  runs,
  onResult,
  onChanged,
  onStop,
}: {
  detail: DatasetDetailData;
  runs: RunState[];
  onResult: (result: CliResult) => void;
  onChanged: () => Promise<void>;
  onStop: (id: string) => Promise<void>;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showPublish, setShowPublish] = useState(false);
  const [tags, setTags] = useState('');
  const [visibility, setVisibility] = useState<'private' | 'public'>('private');
  const [upgrade, setUpgrade] = useState(false);

  const hasManifest = detail.manifestPath != null;
  const relatedRuns = runs.filter((run) => run.kind === 'cli' && (run.cwd === detail.path || run.command.some((arg) => arg.includes(detail.path)))).slice(0, 3);

  const act = async (key: string, fn: () => Promise<CliResult | null>, refresh = true) => {
    setError(null);
    setBusy(key);
    try {
      const result = await fn();
      if (result == null) return;
      onResult(result);
      if (result.ok && refresh) await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(null);
    }
  };

  const addTasks = () =>
    act('add', async () => {
      const picked = await window.harbor.pickFolders(detail.path);
      if (!picked || picked.length === 0) return null;
      return window.harbor.addDatasetTasks(detail.path, picked);
    });

  const publish = async () => {
    setError(null);
    setBusy('publish');
    try {
      await window.harbor.publish({
        paths: [detail.path],
        tags: tags.split(',').map((tag) => tag.trim()).filter(Boolean),
        visibility,
      });
      setShowPublish(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(null);
    }
  };

  const checkTask = async (taskPath: string) => {
    setError(null);
    try {
      await window.harbor.checkTask(taskPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div className="dataset-detail-body">
      <header className="job-header">
        <div>
          <h2>{detail.name} <KindBadge dataset={detail} /></h2>
          {detail.description && <p className="muted">{detail.description}</p>}
          <p className="muted dataset-path">{detail.path}</p>
        </div>
        <div className="job-actions">
          {hasManifest && (
            <>
              <button disabled={busy != null} onClick={() => void addTasks()}>Add tasks…</button>
              <button disabled={busy != null} onClick={() => void act('sync', () => window.harbor.syncDataset(detail.path, upgrade))}>Sync digests</button>
              <label className="checkbox"><input type="checkbox" checked={upgrade} onChange={(event) => setUpgrade(event.target.checked)} /> upgrade</label>
            </>
          )}
          <button disabled={busy != null} onClick={() => setShowPublish((value) => !value)}>Publish…</button>
        </div>
      </header>

      {showPublish && (
        <div className="run-form">
          <div className="field-row">
            <label>Tags<input value={tags} onChange={(event) => setTags(event.target.value)} placeholder="comma-separated, latest is implicit" /></label>
            <label>Visibility
              <select value={visibility} onChange={(event) => setVisibility(event.target.value as 'private' | 'public')}>
                <option value="private">private</option>
                <option value="public">public</option>
              </select>
            </label>
          </div>
          <div className="form-actions">
            <button className="primary" disabled={busy != null} onClick={() => void publish()}>{busy === 'publish' ? 'Publishing…' : 'Publish'}</button>
          </div>
          <p className="muted">Publish runs in the background; follow it under CLI runs below.</p>
        </div>
      )}

      <section className="task-table dataset-tasks">
        <table>
          <thead>
            <tr><th>Task</th><th>Digest</th><th></th></tr>
          </thead>
          <tbody>
            {detail.tasks.length === 0 && (
              <tr><td colSpan={3} className="muted">No tasks yet.{hasManifest ? ' Use Add tasks… to populate the dataset.' : ''}</td></tr>
            )}
            {detail.tasks.map((task) => (
              <tr key={`${task.name}-${task.digest ?? task.path}`}>
                <td>{task.name}</td>
                <td className="muted">{task.digest ? task.digest.slice(0, 19) + '…' : task.path ? 'local' : '—'}</td>
                <td className="row-actions">
                  {task.path && <button onClick={() => void checkTask(task.path!)}>Check</button>}
                  {hasManifest && (
                    <button
                      disabled={busy != null}
                      onClick={() => void act(`remove-${task.name}`, () => window.harbor.removeDatasetTask(detail.path, task.path ?? task.name))}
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

      {error && <p className="error">{error}</p>}

      {relatedRuns.length > 0 && (
        <section className="recent-runs">
          <h3>Recent CLI runs</h3>
          {relatedRuns.map((run) => <RunStatusCard key={run.id} run={run} onStop={onStop} />)}
        </section>
      )}
    </div>
  );
}
