import { useEffect, useState } from 'react';
import type { DatasetGroup } from '../../../shared/datasetGroup';
import { nextTrainingName } from '../../../shared/nextTrainingName';
import type { Training } from '../../../shared/training';
import { trainingModels, type LocalDevice } from '../../../shared/trainingTarget';
import { errorText } from '../../errorText';
import { TrainingRunPicker } from './TrainingRunPicker';
import { useTrainingRuns } from './useTrainingRuns';

const DEFAULT_MAX_TOKENS = 8192;

export function NewTrainingPage({
  hosts,
  onMachines,
  groups,
  trainings,
  onStarted,
}: {
  hosts: string[];
  onMachines: () => void;
  groups: DatasetGroup[];
  trainings: Training[];
  onStarted: (id: string) => void;
}) {
  const [name, setName] = useState<string | null>(null);
  const [local, setLocal] = useState<LocalDevice | null>(null);
  const [selectedHost, setHost] = useState('');
  const host = hosts.includes(selectedHost) ? selectedHost : '';
  const models = trainingModels(host ? 'cuda' : local?.device ?? 'mac');
  const [customModel, setBaseModel] = useState<string | null>(null);
  const baseModel = customModel ?? models[0];
  const [passes, setPasses] = useState('2');
  const [maxTokensText, setMaxTokensText] = useState(String(DEFAULT_MAX_TOKENS));
  const [maxTokens, setMaxTokens] = useState(DEFAULT_MAX_TOKENS);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const problem = host ? null : local?.problem;
  const [otherServer, setOtherServer] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const runs = useTrainingRuns(groups, maxTokens);

  useEffect(() => {
    void window.training.localDevice().then(setLocal).catch((error) => setLocal({ device: null, problem: errorText(error) }));
    void window.training.otherServerRunning().then(setOtherServer);
  }, []);

  const currentName = name ?? nextTrainingName(trainings.map((training) => training.id));
  const chosen = [...(runs?.values() ?? [])].filter((run) => selected.has(run.jobPath) && run.problem === null);
  const sum = (pick: (run: (typeof chosen)[number]) => number) => chosen.reduce((total, run) => total + pick(run), 0);
  const tooLong = sum((run) => run.tooLong);
  const taskCount = new Set(chosen.flatMap((run) => run.tasks)).size;
  const alreadyTraining = trainings.some((training) => training.status === 'running');

  const toggle = (jobPath: string) => {
    const next = new Set(selected);
    if (!next.delete(jobPath)) next.add(jobPath);
    setSelected(next);
  };

  const commitMaxTokens = () => {
    const value = Number.parseInt(maxTokensText, 10);
    const next = value > 0 ? value : DEFAULT_MAX_TOKENS;
    setMaxTokens(next);
    setMaxTokensText(String(next));
  };

  const submit = async () => {
    setError(null);
    if (!currentName.trim()) return setError('Name is required.');
    if (!baseModel.trim()) return setError('Base model is required.');
    const jobPaths = chosen.map((run) => run.jobPath);
    setBusy(true);
    try {
      const training = await window.training.start({
        name: currentName,
        host: host || undefined,
        baseModel,
        jobPaths,
        datasets: groups
          .filter((group) => group.jobs.some((job) => jobPaths.includes(job.path)))
          .map((group) => ({ key: group.key, name: group.name })),
        passes: Math.max(1, Number.parseInt(passes, 10) || 1),
        maxTokens,
      });
      onStarted(training.id);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <div className="run-panel">
      <header className="run-header">
        <h2>New training</h2>
        <button onClick={onMachines}>Remote machines…</button>
      </header>
      <div className="run-form">
        <div className="field-row">
          <label>Name<input value={currentName} onChange={(event) => setName(event.target.value)} /></label>
          <label>Run on
            <select value={host} disabled={busy} onChange={(event) => {
              setHost(event.target.value);
              setBaseModel(null);
              setError(null);
            }}>
              <option value="">{local?.device === 'mac' ? 'This Mac' : local?.device === 'cuda' ? 'This Linux GPU' : 'This computer'}</option>
              {hosts.map((name) => <option key={name} value={name}>{name} · SSH</option>)}
            </select>
          </label>
        </div>
        {host && <p className="warning">Skipper will send training and validation examples, including saved conversations, to {host} over SSH. Training continues there when you quit.</p>}
        <div className="field-row">
          <label>Base model<input list="base-models" value={baseModel} onChange={(event) => setBaseModel(event.target.value)} /></label>
          <datalist id="base-models">{models.map((model) => <option key={model} value={model} />)}</datalist>
          <label>Times through the examples<input value={passes} onChange={(event) => setPasses(event.target.value)} /></label>
        </div>
        {runs ? <TrainingRunPicker groups={groups} runs={runs} selected={selected} onToggle={toggle} /> : <p className="muted">Reading runs…</p>}
        <details className="advanced">
          <summary>Advanced</summary>
          <label>Longest example, in tokens. Longer ones need more memory.
            <input value={maxTokensText} onChange={(event) => setMaxTokensText(event.target.value)} onBlur={commitMaxTokens} />
          </label>
        </details>
        {chosen.length > 0 && (
          <p className="form-intro">
            Uses {sum((run) => run.attempts).toLocaleString()} passing attempts, {sum((run) => run.examples).toLocaleString()} examples from {taskCount} {taskCount === 1 ? 'task' : 'tasks'}.
            {tooLong > 0 && ` Skips ${tooLong.toLocaleString()} that are too long.`}
            {taskCount < 2 && ' Choose runs that cover at least 2 tasks, so one can be held back to check progress.'}
          </p>
        )}
        {!host && otherServer && <p className="warning">A model server is running on this computer. Stop it first, or training may run out of memory.</p>}
        {problem && <p className="error">{problem}</p>}
        {alreadyTraining && <p className="warning">Another training is running. Stop it or wait for it to finish.</p>}
        <div className="form-actions">
          <button className="primary" disabled={busy || (!local && !host) || problem != null || alreadyTraining || taskCount < 2} onClick={() => void submit()}>
            {busy ? 'Starting…' : host ? 'Send examples and start training' : 'Start training'}
          </button>
        </div>
        {error && <p className="error">{error}</p>}
      </div>
    </div>
  );
}
