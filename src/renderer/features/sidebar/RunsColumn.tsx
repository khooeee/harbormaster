import type { DatasetGroup } from '../../../shared/datasetGroup';
import type { JobSummary } from '../../../shared/jobSummary';
import { JobListItem } from './JobListItem';

/** Second column: the selected dataset's runs. */
export function RunsColumn({
  group,
  loaded,
  selectedJobPath,
  onOpenJob,
  onDeleteJob,
  onNewRun,
}: {
  group: DatasetGroup | null;
  loaded: boolean;
  selectedJobPath: string | null;
  onOpenJob: (path: string) => void;
  onDeleteJob: (job: JobSummary) => void;
  onNewRun: (key: string) => void;
}) {
  return (
    <aside className="runs-column" aria-label="Runs">
      <div className="sidebar-header">
        <div className="sidebar-title">
          <h1>{group ? group.name : 'Runs'}</h1>
          {group && (
            <button className="tree-add" aria-label={`New run of ${group.name}`} title="New run" onClick={() => onNewRun(group.key)}>+</button>
          )}
        </div>
        {group && <p className="muted">{group.jobs.length} run{group.jobs.length === 1 ? '' : 's'}</p>}
      </div>
      <ul className="runs-list">
        {loaded && !group && <li className="muted">Select a dataset.</li>}
        {group && group.jobs.length === 0 && <li className="muted">No runs yet.</li>}
        {group?.jobs.map((job) => (
          <JobListItem key={job.path} job={job} selected={job.path === selectedJobPath} onSelect={onOpenJob} onDelete={onDeleteJob} />
        ))}
      </ul>
    </aside>
  );
}
