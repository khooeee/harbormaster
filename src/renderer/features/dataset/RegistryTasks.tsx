import { useCallback, useEffect, useState } from 'react';
import type { RunState } from '../../../shared/runState';
import type { RegistryTasks as Downloaded } from '../../../shared/task';
import { useRegistryDatasets } from '../registry/useRegistryDatasets';
import { RunStatusCard } from '../run/RunStatusCard';

/** A registry dataset's Tasks tab: download every task at the latest version, then open one to read it. */
export function RegistryTasks({
  dataset,
  runs,
  onStop,
  onOpenTask,
}: {
  /** The registry name, such as `org/name`. */
  dataset: string;
  runs: RunState[];
  onStop: (id: string) => Promise<void>;
  onOpenTask: (path: string) => void;
}) {
  const [downloaded, setDownloaded] = useState<Downloaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { datasets: hub } = useRegistryDatasets();
  const hubCount = hub.find((candidate) => candidate.name === dataset.split('@')[0])?.taskCount;

  const load = useCallback(async () => setDownloaded(await window.harbor.listRegistryTasks(dataset)), [dataset]);
  useEffect(() => void load(), [load]);

  const download = downloaded ? runs.find((run) => run.kind === 'cli' && run.cwd === downloaded.dir) : undefined;
  const downloading = download?.status === 'running';
  const failed = download != null && !downloading && (download.status !== 'exited' || download.exitCode !== 0);
  useEffect(() => {
    if (download && download.status !== 'running') void load();
  }, [download?.id, download?.status, load]);

  const start = async () => {
    setError(null);
    try {
      await window.harbor.downloadRegistryTasks(dataset);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
    await load();
  };

  const tasks = downloaded?.tasks ?? [];
  const hasTasks = tasks.length > 0;
  return (
    <>
      <div className="form-actions">
        <button
          className={hasTasks ? undefined : 'primary'}
          disabled={!downloaded || downloading}
          title={hasTasks ? 'Replace these tasks with the latest version' : undefined}
          onClick={() => void start()}
        >
          {downloading ? 'Downloading…' : hasTasks ? 'Download again' : 'Download tasks'}
        </button>
      </div>
      {downloaded && (
        <p className="muted dataset-path">
          {hasTasks
            ? `${tasks.length} task${tasks.length === 1 ? '' : 's'} at the latest version, in ${downloaded.dir}`
            : `Download the latest version of ${hubCount != null ? `all ${hubCount} tasks` : 'every task'} to see what each one asks.`}
        </p>
      )}
      {error && <p className="error">{error}</p>}
      {download && (downloading || failed) && <RunStatusCard run={download} onStop={onStop} />}

      {hasTasks && (
        <section className="task-table">
          <table>
            <thead>
              <tr><th>Task</th><th>Difficulty</th><th>Category</th></tr>
            </thead>
            <tbody>
              {tasks.map((task) => (
                <tr key={task.path} onClick={() => onOpenTask(task.path)}>
                  <td>{task.name}</td>
                  <td className="muted">{task.difficulty ?? '—'}</td>
                  <td className="muted">{task.category ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </>
  );
}
