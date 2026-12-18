import { useEffect, useState } from 'react';
import type { TaskDetail } from '../../../shared/task';
import { TextPanel } from '../trial/TextPanel';
import { TaskFiles } from './TaskFiles';
import { TaskSettings } from './TaskSettings';

/** One task: what it asks the agent, its settings, and its files. */
export function TaskPage({ path, datasetName, onOpenDataset }: { path: string; datasetName: string | null; onOpenDataset: () => void }) {
  const [detail, setDetail] = useState<TaskDetail | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    window.harbor.getTask(path).then(
      (next) => live && setDetail(next),
      (reason: unknown) => live && setError(reason instanceof Error ? reason.message : String(reason)),
    );
    return () => {
      live = false;
    };
  }, [path]);

  if (error) return <div className="empty"><p>{error}</p></div>;
  if (detail === undefined) return null;
  if (detail === null) return <div className="empty"><p>This task is no longer on disk.</p></div>;
  return (
    <div className="dataset-page task-page">
      <header className="job-header">
        <div>
          <nav className="breadcrumb" aria-label="Breadcrumb">
            {datasetName && <><button onClick={onOpenDataset}>{datasetName}</button> / </>}
            Tasks
          </nav>
          <h2>{detail.name}</h2>
          <p className="muted dataset-path">{detail.path}</p>
        </div>
      </header>
      <TextPanel title="Instruction" text={detail.instruction} />
      <TaskSettings config={detail.config} />
      <TaskFiles taskDir={detail.path} files={detail.files} />
    </div>
  );
}
