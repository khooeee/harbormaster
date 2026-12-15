import { formatDateTime } from '../../../shared/formatDateTime';
import { formatShortDate } from '../../../shared/formatShortDate';
import type { JobSummary } from '../../../shared/jobSummary';
import { runLabel } from '../../../shared/runLabel';
import { ContextMenu } from '../../ContextMenu';
import { useContextMenu } from '../../useContextMenu';
import { RunningSpinner } from './RunningSpinner';

export function JobListItem({
  job,
  selected,
  onSelect,
  onDelete,
}: {
  job: JobSummary;
  selected: boolean;
  onSelect: (path: string) => void;
  onDelete?: (job: JobSummary) => void;
}) {
  const { menu, openMenu, closeMenu } = useContextMenu();
  const tooltip = [job.name, job.dataset, job.agent, job.model, formatDateTime(job.startedAt)].filter(Boolean).join('\n');
  const canDelete = onDelete != null && job.status !== 'running';
  return (
    <li>
      <button
        className={`tree-job ${selected ? 'selected' : ''}`}
        title={tooltip}
        onClick={() => onSelect(job.path)}
        onContextMenu={(event) => {
          if (canDelete) openMenu(event, [{ label: 'Delete run…', danger: true, onSelect: () => onDelete(job) }]);
        }}
      >
        {job.status === 'running' ? <RunningSpinner /> : <span className={`dot status-${job.status}`} role="img" aria-label={job.status} />}
        <span className="tree-job-name">{runLabel(job)}</span>
        <span className="muted">{formatShortDate(job.startedAt)}</span>
        <span>{job.score}</span>
      </button>
      {menu && <ContextMenu x={menu.x} y={menu.y} items={menu.items} onClose={closeMenu} />}
    </li>
  );
}
