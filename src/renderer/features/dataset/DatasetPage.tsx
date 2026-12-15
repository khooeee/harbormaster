import type { DatasetGroup } from '../../../shared/datasetGroup';
import type { RunState } from '../../../shared/runState';
import type { DatasetTab } from '../../view';
import { DatasetRuns } from './DatasetRuns';
import { DatasetTasks } from './DatasetTasks';
import { KindBadge } from './KindBadge';

export function DatasetPage({
  group,
  runs,
  tab,
  onSelectTab,
  onNewRun,
  onOpenJob,
  onChanged,
  onStop,
}: {
  group: DatasetGroup;
  runs: RunState[];
  tab: DatasetTab;
  onSelectTab: (tab: DatasetTab) => void;
  onNewRun: () => void;
  onOpenJob: (path: string) => void;
  onChanged: () => Promise<unknown>;
  onStop: (id: string) => Promise<void>;
}) {
  const { dataset } = group;
  return (
    <div className="dataset-page">
      <header className="job-header">
        <div>
          <h2>{group.name} {dataset && <KindBadge dataset={dataset} />}</h2>
          {dataset?.description && <p className="muted">{dataset.description}</p>}
          <p className="muted dataset-path">{dataset?.path ?? 'No local task files'}</p>
        </div>
        <div className="job-actions">
          <button className="primary" onClick={onNewRun}>New run</button>
        </div>
      </header>
      <nav className="page-tabs">
        <button className={tab === 'runs' ? 'active' : ''} aria-pressed={tab === 'runs'} onClick={() => onSelectTab('runs')}>Runs ({group.jobs.length})</button>
        <button className={tab === 'tasks' ? 'active' : ''} aria-pressed={tab === 'tasks'} onClick={() => onSelectTab('tasks')}>Tasks{dataset ? ` (${dataset.taskCount})` : ''}</button>
      </nav>
      {tab === 'runs' ? (
        <DatasetRuns group={group} onOpenJob={onOpenJob} onStop={onStop} />
      ) : dataset ? (
        <DatasetTasks dataset={dataset} runs={runs} onChanged={onChanged} onStop={onStop} />
      ) : (
        <p className="muted">This dataset has no local task files to manage. Open a run to see its tasks.</p>
      )}
    </div>
  );
}
