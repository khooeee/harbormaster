import { formatDateTime } from '../../../shared/formatDateTime';
import type { JobSummary } from '../../../shared/jobSummary';

export function JobListItem({ job, selected, onSelect }: { job: JobSummary; selected: boolean; onSelect: (path: string) => void }) {
  return (
    <button className={`job-item ${selected ? 'selected' : ''}`} onClick={() => onSelect(job.path)}>
      <span className="job-item-top">
        <strong>{job.name}</strong>
        <span className={`badge status-${job.status}`}>{job.status}</span>
      </span>
      <span className="job-item-meta">{job.dataset ?? job.benchmark}</span>
      <span className="job-item-meta">{job.agent ?? '—'} · {job.model ?? '—'}</span>
      <span className="job-item-bottom">
        <span>{job.score}</span>
        <span>{formatDateTime(job.startedAt)}</span>
      </span>
    </button>
  );
}
