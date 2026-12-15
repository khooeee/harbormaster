import { formatDateTime } from '../../../shared/formatDateTime';
import { formatTokens } from '../../../shared/formatTokens';
import type { JobDetail } from '../../../shared/jobDetail';
import { runLabel } from '../../../shared/runLabel';
import type { RunState } from '../../../shared/runState';

export function JobHeader({
  detail,
  datasetName,
  activeRun,
  onOpenDataset,
  onRefresh,
  onResume,
  onStopRun,
}: {
  detail: JobDetail;
  datasetName: string | null;
  activeRun: RunState | null;
  onOpenDataset: () => void;
  onRefresh: () => void;
  onResume: (jobPath: string) => void;
  onStopRun: (id: string) => void;
}) {
  return (
    <header className="job-header">
      <div>
        <nav className="breadcrumb" aria-label="Breadcrumb">
          {datasetName && <><button onClick={onOpenDataset}>{datasetName}</button> / </>}
          {detail.name}
        </nav>
        <h2>{runLabel(detail)}</h2>
        <p className="muted">{detail.dataset ?? detail.folder} · {detail.agent ?? '—'} · {detail.model ?? '—'}</p>
        <p className="muted">{formatDateTime(detail.startedAt)} → {detail.finishedAt ? formatDateTime(detail.finishedAt) : 'unfinished'}</p>
      </div>
      <div className="score-block">
        <span className="score">{detail.score}</span>
        <span className="muted">{detail.passed} passed · {detail.failed} failed · {detail.errored} errored · {detail.cancelled} cancelled · {detail.pending} pending</span>
        <span className="muted">{formatTokens(detail.inputTokens)} in · {formatTokens(detail.outputTokens)} out{detail.costUsd != null ? ` · $${detail.costUsd.toFixed(4)}` : ''}</span>
      </div>
      <div className="job-actions">
        <button onClick={onRefresh}>Refresh</button>
        {activeRun ? (
          <button className="danger" onClick={() => onStopRun(activeRun.id)}>Stop</button>
        ) : detail.status !== 'finished' ? (
          <button className="primary" onClick={() => onResume(detail.path)}>Resume</button>
        ) : null}
      </div>
    </header>
  );
}
