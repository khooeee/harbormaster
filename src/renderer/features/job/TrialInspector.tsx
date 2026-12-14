import { useEffect, useState } from 'react';
import type { TrialDetail } from '../../../shared/trialDetail';
import { TrajectoryView } from '../trial/TrajectoryView';
import { TextPanel } from '../trial/TextPanel';

const TABS = ['Trajectory', 'Verifier', 'Terminal', 'Logs', 'Result'] as const;
type Tab = typeof TABS[number];

export function TrialInspector({ trialPath, onClose }: { trialPath: string; onClose: () => void }) {
  const [detail, setDetail] = useState<TrialDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('Trajectory');

  useEffect(() => {
    let cancelled = false;
    setDetail(null);
    setError(null);
    setTab('Trajectory');
    window.harbor.getTrial(trialPath)
      .then((next) => { if (!cancelled) setDetail(next); })
      .catch((err: unknown) => { if (!cancelled) setError(err instanceof Error ? err.message : String(err)); });
    return () => { cancelled = true; };
  }, [trialPath]);

  return (
    <aside className="trial-inspector">
      <div className="trial-header">
        <div>
          <h3>{detail?.taskName ?? trialPath.split('/').pop()}</h3>
          <p className="muted">{detail ? `${detail.status} · reward ${detail.reward ?? '—'} · ${detail.exception ?? 'no exception'}` : 'Loading…'}</p>
        </div>
        <button onClick={onClose}>Close</button>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="tabs">
        {TABS.map((item) => <button key={item} className={tab === item ? 'active' : ''} onClick={() => setTab(item)}>{item}</button>)}
      </div>
      <div className="tab-body">
        {!detail ? <p className="muted">Loading trial…</p> : tab === 'Trajectory' ? (
          <TrajectoryView steps={detail.trajectory} />
        ) : tab === 'Verifier' ? (
          <>
            <TextPanel title="Reward" text={detail.files.reward} />
            <TextPanel title="Test output" text={detail.files.testStdout} />
          </>
        ) : tab === 'Terminal' ? (
          <TextPanel title="Terminal" text={detail.files.terminal} />
        ) : tab === 'Logs' ? (
          <>
            <TextPanel title="Trial log" text={detail.files.trialLog} />
            <TextPanel title="Exception" text={detail.files.exception} />
          </>
        ) : (
          <TextPanel title="Result JSON" text={detail.files.resultJson} />
        )}
      </div>
    </aside>
  );
}
