import { useEffect, useState } from 'react';
import type { ChatTarget } from '../../../shared/chat';
import type { DatasetGroup } from '../../../shared/datasetGroup';
import { formatDateTime } from '../../../shared/formatDateTime';
import type { RunPreset } from '../../../shared/runPreset';
import type { ServedModel } from '../../../shared/servedModel';
import type { TrainingDetail } from '../../../shared/training';
import { errorText } from '../../errorText';
import { ChatList } from '../chat/ChatList';
import { LossChart } from './LossChart';
import { TestModel } from './TestModel';

export function TrainingPage({
  id,
  changes,
  groups,
  served,
  onTest,
  onOpenJob,
  onOpenChat,
  onChatDeleted,
}: {
  id: string;
  /** Goes up when the training may have changed. */
  changes: number;
  groups: DatasetGroup[];
  served: ServedModel | null;
  onTest: (datasetKey: string, preset: RunPreset) => void;
  onOpenJob: (path: string) => void;
  onOpenChat: (target: ChatTarget) => void;
  onChatDeleted: (id: string) => void;
}) {
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const act = async (action: (id: string) => Promise<void>) => {
    setActionError('');
    setBusy(true);
    try { await action(id); }
    catch (err) { setActionError(errorText(err)); }
    finally { setBusy(false); }
  };
  const [training, setTraining] = useState<TrainingDetail | null | undefined>(undefined);
  useEffect(() => {
    let current = true;
    void window.training.get(id).then((next) => {
      if (current) setTraining(next);
    });
    return () => {
      current = false;
    };
  }, [id, changes]);

  if (training === undefined) return null;
  if (training === null) return <div className="empty"><p>This training is no longer on disk.</p></div>;

  const running = training.status === 'running';
  const rlvr = training.method === 'rlvr';
  const step = (rlvr ? training.rewards.at(-1)?.step : training.train.at(-1)?.step) ?? 0;
  const measured = rlvr ? training.rewards.length + training.heldPass.length > 0 : training.train.length + training.heldBack.length > 0;
  const engine = rlvr ? (training.device === 'cuda' ? 'TRL' : 'Unsloth') : (training.device ? 'Unsloth' : 'MLX-LM');
  const where = training.remote?.host ?? (training.device === 'cuda' ? 'Linux GPU' : 'Mac');
  return (
    <div className="dataset-page">
      <header className="job-header">
        <div>
          <h2>{training.id} <span className={`badge status-${training.status}`}>{training.status}</span></h2>
          <p className="muted">{engine} · {where} · {training.baseModel} · {formatDateTime(training.createdAt)}</p>
          <p className="muted">
            {rlvr
              ? `${training.attempts} attempts per task · ${training.examples} training tasks · ${training.heldBackTasks} held back · ${training.maxTurns ?? 8} turns · ${training.datasets.map((dataset) => dataset.name).join(', ')}`
              : `${training.attempts.toLocaleString()} passing attempts · ${training.examples.toLocaleString()} examples · ${training.heldBackTasks} ${training.heldBackTasks === 1 ? 'task' : 'tasks'} held back · from ${training.datasets.map((dataset) => dataset.name).join(', ')}`}
          </p>
        </div>
        <div className="score-block">
          <span className="muted">Step {step.toLocaleString()} of {training.steps.toLocaleString()}</span>
          {running && <button className="danger" disabled={busy} onClick={() => void act(window.training.stop)}>Stop</button>}
          {training.remote && !running && training.hasModel && (training.downloaded
            ? <span className="muted">Adapter downloaded</span>
            : <button disabled={busy} onClick={() => void act(window.training.download)}>{busy ? 'Downloading…' : 'Download adapter'}</button>)}
        </div>
      </header>
      {actionError && <p className="error">{actionError}</p>}
      {training.connectionError && <p className="warning">Reconnecting to {training.remote?.host}… {training.connectionError}</p>}
      {training.error && <p className="error">{training.error}</p>}
      {running && !training.connectionError && !measured && <p className="muted">Getting ready. The first training downloads the trainer and the base model, which can take a while.</p>}
      {measured && (rlvr
        ? <LossChart
            heading="Reward"
            blurb="Average verifier score. Higher is better."
            trainName="Reward"
            heldName="Held-back pass rate"
            train={training.rewards.map((point) => ({ step: point.step, loss: point.reward }))}
            heldBack={training.heldPass.map((point) => ({ step: point.step, loss: point.pass }))}
            steps={training.steps}
          />
        : <LossChart train={training.train} heldBack={training.heldBack} steps={training.steps} />)}
      {rlvr && training.device === 'cuda' && <p className="muted">Held-back tasks are left out of training. Use Test to measure them.</p>}
      {training.status === 'stopped' && (
        <p className="muted">{training.hasModel ? 'Stopped early. You can still test the last saved model.' : 'Stopped before a model was saved.'}</p>
      )}
      {!running && training.hasModel && (
        <>
          <TestModel training={training} groups={groups} served={served} onTest={onTest} onOpenJob={onOpenJob} />
          <ChatList trainingId={id} onOpen={onOpenChat} onDeleted={onChatDeleted} />
        </>
      )}
      <details className="invocation" open={training.status === 'error'}>
        <summary>Log</summary>
        <pre>{training.log || 'No output yet.'}</pre>
      </details>
    </div>
  );
}
