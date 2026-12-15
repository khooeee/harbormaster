import type { DatasetGroup } from '../../../shared/datasetGroup';
import { JobListItem } from './JobListItem';

export function DatasetTreeItem({
  group,
  expanded,
  selected,
  selectedJobPath,
  onSetExpanded,
  onOpen,
  onOpenJob,
  onNewRun,
}: {
  group: DatasetGroup;
  expanded: boolean;
  selected: boolean;
  selectedJobPath: string | null;
  onSetExpanded: (expanded: boolean) => void;
  onOpen: () => void;
  onOpenJob: (path: string) => void;
  onNewRun: () => void;
}) {
  const hasJobs = group.jobs.length > 0;
  const toggle = () => onSetExpanded(!expanded);
  const hidesSelectedJob = !expanded && group.jobs.some((job) => job.path === selectedJobPath);
  return (
    <li>
      <div className={`tree-row ${selected || hidesSelectedJob ? 'selected' : ''}`}>
        <button
          className="tree-toggle"
          aria-label={`${expanded ? 'Hide' : 'Show'} runs of ${group.name}`}
          aria-expanded={expanded}
          disabled={!hasJobs}
          onClick={toggle}
        >
          {hasJobs ? (expanded ? '▾' : '▸') : ''}
        </button>
        <button
          className="tree-name"
          title={group.dataset?.path ?? group.name}
          aria-expanded={hasJobs ? expanded : undefined}
          onClick={() => {
            if (hasJobs) toggle();
            onOpen();
          }}
        >
          {group.name}
        </button>
        {group.running && <span className="dot status-running" role="img" aria-label="Running" />}
        <button className="tree-add" aria-label={`New run of ${group.name}`} title="New run" onClick={onNewRun}>+</button>
      </div>
      {expanded && hasJobs && (
        <ul className="tree-jobs">
          {group.jobs.map((job) => (
            <JobListItem key={job.path} job={job} selected={job.path === selectedJobPath} onSelect={onOpenJob} />
          ))}
        </ul>
      )}
    </li>
  );
}
