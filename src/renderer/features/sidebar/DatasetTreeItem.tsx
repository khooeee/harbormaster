import type { DatasetGroup } from '../../../shared/datasetGroup';
import { datasetOrigin } from '../../../shared/datasetOrigin';
import { datasetTooltip } from '../../../shared/datasetTooltip';
import { isInside } from '../../../shared/isInside';
import type { JobSummary } from '../../../shared/jobSummary';
import { runLabel } from '../../../shared/runLabel';
import { ContextMenu, type ContextMenuItem } from '../../ContextMenu';
import { useContextMenu } from '../../useContextMenu';
import { JobListItem } from './JobListItem';
import { RunningSpinner } from './RunningSpinner';

export function DatasetTreeItem({
  group,
  expanded,
  selected,
  selectedJobPath,
  datasetsRoot,
  onSetExpanded,
  onOpen,
  onOpenJob,
  onNewRun,
  onDeleteJobs,
  onDeleteDataset,
}: {
  group: DatasetGroup;
  expanded: boolean;
  selected: boolean;
  selectedJobPath: string | null;
  datasetsRoot: string | null;
  onSetExpanded: (expanded: boolean) => void;
  onOpen: () => void;
  onOpenJob: (path: string) => void;
  onNewRun: () => void;
  onDeleteJobs: (jobPaths: string[], label: string) => void;
  onDeleteDataset: (dir: string, label: string) => void;
}) {
  const { menu, openMenu, closeMenu } = useContextMenu();
  const hasJobs = group.jobs.length > 0;
  const toggle = () => onSetExpanded(!expanded);
  const hidesSelectedJob = !expanded && group.jobs.some((job) => job.path === selectedJobPath);
  // A run that has just started has no row of its own until Harbor saves its job.
  const showsRunningJob = expanded && group.jobs.some((job) => job.status === 'running');
  const { origin } = datasetOrigin(group);
  const canDeleteDataset =
    group.dataset != null && datasetsRoot != null && group.dataset.path !== datasetsRoot && isInside(group.dataset.path, datasetsRoot);

  const menuItems = (): ContextMenuItem[] => {
    const items: ContextMenuItem[] = [];
    if (canDeleteDataset) {
      items.push({ label: 'Delete dataset…', danger: true, onSelect: () => onDeleteDataset(group.dataset!.path, group.name) });
    }
    if (hasJobs) {
      items.push({
        label: 'Delete all runs',
        danger: true,
        onSelect: () => onDeleteJobs(group.jobs.map((job) => job.path), group.name),
      });
    }
    return items;
  };

  const deleteJob = (job: JobSummary) => onDeleteJobs([job.path], runLabel(job));

  return (
    <li>
      <div
        className={`tree-row ${selected || hidesSelectedJob ? 'selected' : ''}`}
        onContextMenu={(event) => openMenu(event, menuItems())}
      >
        <button
          className="tree-toggle"
          aria-label={`${expanded ? 'Hide' : 'Show'} runs of ${group.name}`}
          aria-expanded={expanded}
          disabled={!hasJobs}
          onClick={toggle}
        >
          {hasJobs ? (expanded ? '▾' : '▸') : ''}
        </button>
        {group.running && !showsRunningJob && <RunningSpinner />}
        <button
          className="tree-name"
          title={datasetTooltip(group)}
          aria-expanded={hasJobs ? expanded : undefined}
          onClick={() => {
            if (hasJobs) toggle();
            onOpen();
          }}
        >
          {group.name}
        </button>
        {origin === 'registry' && <span className="badge">registry</span>}
        <button className="tree-add" aria-label={`New run of ${group.name}`} title="New run" onClick={onNewRun}>+</button>
      </div>
      {expanded && hasJobs && (
        <ul className="tree-jobs">
          {group.jobs.map((job) => (
            <JobListItem
              key={job.path}
              job={job}
              selected={job.path === selectedJobPath}
              onSelect={onOpenJob}
              onDelete={deleteJob}
            />
          ))}
        </ul>
      )}
      {menu && <ContextMenu x={menu.x} y={menu.y} items={menu.items} onClose={closeMenu} />}
    </li>
  );
}
