import type { DatasetGroup } from '../../../shared/datasetGroup';
import { datasetOrigin } from '../../../shared/datasetOrigin';
import { shortDatasetVersion } from '../../../shared/datasetTooltip';
import type { JobSummary } from '../../../shared/jobSummary';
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
  onDeleteJob,
}: {
  group: DatasetGroup;
  runs: RunState[];
  tab: DatasetTab;
  onSelectTab: (tab: DatasetTab) => void;
  onNewRun: () => void;
  onOpenJob: (path: string) => void;
  onChanged: () => Promise<unknown>;
  onStop: (id: string) => Promise<void>;
  onDeleteJob: (job: JobSummary) => void;
}) {
  const { dataset } = group;
  const { origin, source } = datasetOrigin(group);
  const version = shortDatasetVersion(source?.version ?? null);
  const subtitle = dataset
    ? dataset.path
    : origin === 'registry'
      ? `From the Harbor registry${version ? ` · version ${version}` : ''}`
      : origin === 'path'
        ? (source?.path ?? source?.name ?? 'Local dataset')
        : 'Source unknown';
  return (
    <div className="dataset-page">
      <header className="job-header">
        <div>
          <h2>{group.name} {dataset && <KindBadge dataset={dataset} />}</h2>
          {dataset?.description && <p className="muted">{dataset.description}</p>}
          <p className="muted dataset-path">{subtitle}</p>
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
        <DatasetRuns group={group} onOpenJob={onOpenJob} onStop={onStop} onDeleteJob={onDeleteJob} />
      ) : dataset ? (
        <DatasetTasks dataset={dataset} runs={runs} onChanged={onChanged} onStop={onStop} />
      ) : (
        <p className="muted">
          {origin === 'registry'
            ? 'Harbor downloads these tasks when you run the dataset. Open a run to see them.'
            : origin === 'path'
              ? 'This dataset runs from a local folder the app does not scan. Open a run to see its tasks.'
              : 'Open a run to see this dataset\u2019s tasks.'}
        </p>
      )}
    </div>
  );
}
