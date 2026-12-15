import { formatDateTime } from '../../../shared/formatDateTime';
import { formatShortDate } from '../../../shared/formatShortDate';
import type { JobSummary } from '../../../shared/jobSummary';
import { runLabel } from '../../../shared/runLabel';
import { RunningSpinner } from './RunningSpinner';

export function JobListItem({ job, selected, onSelect }: { job: JobSummary; selected: boolean; onSelect: (path: string) => void }) {
  const tooltip = [job.name, job.dataset, job.agent, job.model, formatDateTime(job.startedAt)].filter(Boolean).join('\n');
  return (
    <li>
      <button className={`tree-job ${selected ? 'selected' : ''}`} title={tooltip} onClick={() => onSelect(job.path)}>
        {job.status === 'running' ? <RunningSpinner /> : <span className={`dot status-${job.status}`} role="img" aria-label={job.status} />}
        <span className="tree-job-name">{runLabel(job)}</span>
        <span className="muted">{formatShortDate(job.startedAt)}</span>
        <span>{job.score}</span>
      </button>
    </li>
  );
}
