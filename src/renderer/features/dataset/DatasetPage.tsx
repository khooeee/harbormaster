import type { DatasetGroup } from '../../../shared/datasetGroup';
import { datasetOrigin } from '../../../shared/datasetOrigin';
import { shortDatasetVersion } from '../../../shared/datasetTooltip';
import type { JobSummary } from '../../../shared/jobSummary';
import type { RunState } from '../../../shared/runState';
import type { DatasetTab } from '../../view';
import { DatasetRuns } from './DatasetRuns';
import { DatasetTasks } from './DatasetTasks';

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
    ? `Local ${dataset.kind} · ${dataset.path}`
    : origin === 'registry'
      ? `From the Harbor registry${version ? ` · version ${version}` : ''}`
      : origin === 'path'
        ? (source?.path ?? source?.name ?? 'Local dataset')
        : 'Source unknown';
  return (
    <div className="dataset-page">
      <header className="job-header">
        <div>
          <h2>{group.name}</h2>
          {dataset?.description && <p className="muted">{dataset.description}</p>}
          <p className="muted dataset-path">{subtitle}</p>
        </div>
      </header>
      {dataset && (
        <nav className="page-tabs">
          <button className={tab === 'runs' ? 'active' : ''} aria-pressed={tab === 'runs'} onClick={() => onSelectTab('runs')}>Runs ({group.jobs.length})</button>
          <button className={tab === 'tasks' ? 'active' : ''} aria-pressed={tab === 'tasks'} onClick={() => onSelectTab('tasks')}>Tasks ({dataset.taskCount})</button>
        </nav>
      )}
      {!dataset || tab === 'runs' ? (
        <DatasetRuns group={group} onNewRun={onNewRun} onOpenJob={onOpenJob} onStop={onStop} onDeleteJob={onDeleteJob} />
      ) : (
        <DatasetTasks dataset={dataset} runs={runs} onChanged={onChanged} onStop={onStop} />
      )}
    </div>
  );
}
