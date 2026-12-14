import { useMemo, useState } from 'react';
import { formatDuration } from '../../../shared/formatDuration';
import { formatTokens } from '../../../shared/formatTokens';
import type { TrialStatus } from '../../../shared/trialStatus';
import type { TrialSummary } from '../../../shared/trialSummary';

const FILTERS: { id: TrialStatus | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'passed', label: 'Passed' },
  { id: 'failed', label: 'Failed' },
  { id: 'error', label: 'Error' },
  { id: 'timeout', label: 'Timeout' },
  { id: 'cancelled', label: 'Cancelled' },
  { id: 'running', label: 'Running' },
  { id: 'pending', label: 'Pending' },
];

export function TaskTable({ trials, selectedPath, onSelect }: { trials: TrialSummary[]; selectedPath: string | null; onSelect: (path: string) => void }) {
  const [filter, setFilter] = useState<TrialStatus | 'all'>('all');
  const visible = useMemo(() => trials.filter((trial) => filter === 'all' || trial.status === filter), [trials, filter]);

  return (
    <section className="task-table">
      <div className="filters">
        {FILTERS.map((item) => (
          <button key={item.id} className={filter === item.id ? 'active' : ''} onClick={() => setFilter(item.id)}>{item.label}</button>
        ))}
      </div>
      <table>
        <thead>
          <tr><th>Task</th><th>Status</th><th>Reward</th><th>Exception</th><th>Duration</th><th>Tokens</th><th>Episodes</th></tr>
        </thead>
        <tbody>
          {visible.map((trial) => (
            <tr key={trial.path} className={`${trial.path === selectedPath ? 'selected' : ''} ${trial.status === 'pending' ? 'pending' : ''}`} onClick={() => trial.status !== 'pending' && onSelect(trial.path)}>
              <td>{trial.taskName}</td>
              <td><span className={`badge status-${trial.status}`}>{trial.status}</span></td>
              <td>{trial.reward ?? '—'}</td>
              <td>{trial.exception ?? '—'}</td>
              <td>{formatDuration(trial.durationMs)}</td>
              <td>{formatTokens((trial.inputTokens ?? 0) + (trial.outputTokens ?? 0))}</td>
              <td>{trial.episodes ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {visible.length === 0 && <p className="muted">No trials match this filter.</p>}
    </section>
  );
}
