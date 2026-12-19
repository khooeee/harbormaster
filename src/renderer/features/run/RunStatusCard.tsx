import { formatDateTime } from '../../../shared/formatDateTime';
import type { RunState } from '../../../shared/runState';

export function RunStatusCard({ run, onStop }: { run: RunState; onStop: (id: string) => void }) {
  return (
    <article className={`run-card status-${run.status}`}>
      <header>
        <strong>{run.kind} · {run.status}</strong>
        <span className="muted">{formatDateTime(run.startedAt)}{run.exitCode != null ? ` · exit ${run.exitCode}` : ''}{run.signal ? ` · ${run.signal}` : ''}</span>
      </header>
      <pre className="run-command">{run.command.join(' ')}</pre>
      {run.error && <p className="error">{run.error}</p>}
      <details open={run.status === 'error'}>
        <summary>Log</summary>
        <pre className="run-log">{run.log || 'No output yet.'}</pre>
      </details>
      {run.status === 'running' && <button className="danger" onClick={() => onStop(run.id)}>Stop</button>}
    </article>
  );
}
