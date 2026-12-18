import { useEffect, useState } from 'react';
import type { DatasetGroup } from '../../../shared/datasetGroup';
import { nextTrainingName } from '../../../shared/nextTrainingName';
import { RLVR_ATTEMPTS, RLVR_MAX_TURNS, RLVR_STEPS } from '../../../shared/rlvr';
import type { Training, TrainingMethod } from '../../../shared/training';
import { trainingModels, type LocalDevice } from '../../../shared/trainingTarget';
import { errorText } from '../../errorText';
import { TrainingRunPicker } from './TrainingRunPicker';
import { useTrainingRuns } from './useTrainingRuns';

const DEFAULT_MAX_TOKENS = 8192;

export function NewTrainingPage({
  hosts, onMachines, groups, trainings, onStarted,
}: {
  hosts: string[];
  onMachines: () => void;
  groups: DatasetGroup[];
  trainings: Training[];
  onStarted: (id: string) => void;
}) {
  const [name, setName] = useState<string | null>(null);
  const [method, setMethod] = useState<TrainingMethod>('sft');
  const [local, setLocal] = useState<LocalDevice | null>(null);
  const [selectedHost, setHost] = useState('');
  const host = hosts.includes(selectedHost) ? selectedHost : '';
  const models = trainingModels(host ? 'cuda' : local?.device ?? 'mac');
  const [customModel, setBaseModel] = useState<string | null>(null);
  const [passes, setPasses] = useState('2');
  const [attempts, setAttempts] = useState(String(RLVR_ATTEMPTS));
  const [steps, setSteps] = useState(String(RLVR_STEPS));
  const [maxTurns, setMaxTurns] = useState(String(RLVR_MAX_TURNS));
  const [startFrom, setStartFrom] = useState('');
  const [runPath, setRunPath] = useState('');
  const [maxTokensText, setMaxTokensText] = useState(String(DEFAULT_MAX_TOKENS));
  const [maxTokens, setMaxTokens] = useState(DEFAULT_MAX_TOKENS);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const problem = host ? null : local?.problem;
  const [otherServer, setOtherServer] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const runs = useTrainingRuns(groups, maxTokens);
  const rlvr = method === 'rlvr';
  const target = host ? 'cuda' : local?.device ?? 'mac';
  const datasets = groups.flatMap((group) => group.dataset?.runPath && group.dataset.taskCount >= 2 ? [group] : []);
  const dataset = datasets.find((group) => group.dataset?.runPath === runPath) ?? datasets[0];
  const priors = trainings.filter((training) => training.status === 'finished' && (training.device ?? 'mac') === target);
  const prior = priors.find((training) => training.id === startFrom);
  const baseModel = prior?.baseModel ?? customModel ?? models[0];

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
    setBusy(true);
    try {
      const training = rlvr
        ? await window.training.start({
            method: 'rlvr', name: currentName, host: host || undefined, baseModel, jobPaths: [], passes: 1, maxTokens,
            datasets: dataset ? [{ key: dataset.key, name: dataset.name }] : [],
            rlvr: {
              runPath: dataset?.dataset?.runPath ?? '',
              attempts: Number.parseInt(attempts, 10),
              steps: Number.parseInt(steps, 10),
              maxTurns: Number.parseInt(maxTurns, 10),
              maxTokens,
              startFrom: prior?.id ?? null,
            },
          })
        : await window.training.start({
            name: currentName, host: host || undefined, baseModel,
            jobPaths: chosen.map((run) => run.jobPath),
            datasets: groups
              .filter((group) => group.jobs.some((job) => chosen.some((run) => run.jobPath === job.path)))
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
          <label>Method
            <select value={method} disabled={busy} onChange={(event) => { setMethod(event.target.value as TrainingMethod); setError(null); }}>
              <option value="sft">SFT</option>
              <option value="rlvr">RLVR</option>
            </select>
          </label>
          <label>Run on
            <select value={host} disabled={busy} onChange={(event) => { setHost(event.target.value); setBaseModel(null); setStartFrom(''); setError(null); }}>
              <option value="">{local?.device === 'mac' ? 'This Mac' : local?.device === 'cuda' ? 'This Linux GPU' : 'This computer'}</option>
              {hosts.map((item) => <option key={item} value={item}>{item} · SSH</option>)}
            </select>
          </label>
        </div>
        {host && <p className="warning">{rlvr
          ? `Skipper will send the dataset to ${host} over SSH. Training continues there when you quit.`
          : `Skipper will send training and validation examples, including saved conversations, to ${host} over SSH. Training continues there when you quit.`}
        </p>}
        {rlvr && <p className="form-intro">The model attempts each task, Harbor grades the attempts, and training reinforces the better ones.</p>}
        <div className="field-row">
          {rlvr && (
            <label>Start from
              <select value={prior?.id ?? ''} disabled={busy} onChange={(event) => setStartFrom(event.target.value)}>
                <option value="">Base model</option>
                {priors.map((training) => <option key={training.id} value={training.id}>{training.id}</option>)}
              </select>
            </label>
          )}
          <label>Base model<input list="base-models" value={baseModel} disabled={prior != null} onChange={(event) => setBaseModel(event.target.value)} /></label>
          <datalist id="base-models">{models.map((model) => <option key={model} value={model} />)}</datalist>
          {!rlvr && <label>Times through the examples<input value={passes} onChange={(event) => setPasses(event.target.value)} /></label>}
        </div>
        {rlvr && (
          <>
            <label>Dataset
              <select value={dataset?.dataset?.runPath ?? ''} disabled={busy || datasets.length === 0} onChange={(event) => setRunPath(event.target.value)}>
                {datasets.length === 0 && <option value="">No dataset with 2 or more tasks</option>}
                {datasets.map((group) => <option key={group.key} value={group.dataset?.runPath ?? ''}>{group.name}</option>)}
              </select>
            </label>
            <div className="field-row">
              <label>Attempts per task<input value={attempts} onChange={(event) => setAttempts(event.target.value)} /></label>
              <label>Steps<input value={steps} onChange={(event) => setSteps(event.target.value)} /></label>
              <label>Agent turns<input value={maxTurns} onChange={(event) => setMaxTurns(event.target.value)} /></label>
            </div>
          </>
        )}
        {!rlvr && (runs ? <TrainingRunPicker groups={groups} runs={runs} selected={selected} onToggle={toggle} /> : <p className="muted">Reading runs…</p>)}
        {!rlvr && (
          <details className="advanced">
            <summary>Advanced</summary>
            <label>Longest example, in tokens. Longer ones need more memory.
              <input value={maxTokensText} onChange={(event) => setMaxTokensText(event.target.value)} onBlur={commitMaxTokens} />
            </label>
          </details>
        )}
        {!rlvr && chosen.length > 0 && (
          <p className="form-intro">
            Uses {sum((run) => run.attempts).toLocaleString()} passing attempts, {sum((run) => run.examples).toLocaleString()} examples from {taskCount} {taskCount === 1 ? 'task' : 'tasks'}.
            {tooLong > 0 && ` Skips ${tooLong.toLocaleString()} that are too long.`}
          </p>
        )}
        {!host && otherServer && <p className="warning">A model server is running on this computer. Stop it first, or training may run out of memory.</p>}
        {!rlvr && chosen.length > 0 && taskCount < 2 && <p className="warning">Choose runs that cover at least 2 tasks, so one can be held back to check progress.</p>}
        {rlvr && datasets.length === 0 && <p className="warning">Add a local dataset with at least 2 tasks, so one can be held back.</p>}
        {problem && <p className="error">{problem}</p>}
        {alreadyTraining && <p className="warning">Another training is running. Stop it or wait for it to finish.</p>}
        <div className="form-actions">
          <button className="primary" disabled={busy || (!local && !host) || problem != null || alreadyTraining || (rlvr && !dataset)} onClick={() => {
            if (!rlvr && taskCount < 2) return setError('Choose runs that cover at least 2 tasks, so one can be held back to check progress.');
            void submit();
          }}>
            {busy ? 'Starting…' : host ? (rlvr ? 'Send the dataset and start RLVR' : 'Send examples and start training') : (rlvr ? 'Start RLVR' : 'Start training')}
          </button>
        </div>
        {error && <p className="error">{error}</p>}
      </div>
    </div>
  );
}
