import { useEffect, useState } from 'react';
import type { DatasetGroup } from '../../../shared/datasetGroup';
import { nextTrainingName } from '../../../shared/nextTrainingName';
import type { Training } from '../../../shared/training';
import { errorText } from '../../errorText';
import { TrainingRunPicker } from './TrainingRunPicker';
import { useTrainingRuns } from './useTrainingRuns';

// Qwen3.5 is left out: training its 4B model needs over 27 GB even for short examples, and Qwen3's needs 9 GB.
const BASE_MODELS = ['mlx-community/Qwen3-4B-4bit', 'mlx-community/Qwen3-1.7B-4bit', 'mlx-community/Qwen3-8B-4bit'];
const DEFAULT_MAX_TOKENS = 8192;

export function NewTrainingPage({
  groups,
  trainings,
  onStarted,
}: {
  groups: DatasetGroup[];
  trainings: Training[];
  onStarted: (id: string) => void;
}) {
  const [name, setName] = useState<string | null>(null);
  const [baseModel, setBaseModel] = useState(BASE_MODELS[0]);
  const [passes, setPasses] = useState('2');
  const [maxTokensText, setMaxTokensText] = useState(String(DEFAULT_MAX_TOKENS));
  const [maxTokens, setMaxTokens] = useState(DEFAULT_MAX_TOKENS);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [problem, setProblem] = useState<string | null>(null);
  const [otherServer, setOtherServer] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const runs = useTrainingRuns(groups, maxTokens);

  useEffect(() => {
    void window.training.problem().then(setProblem);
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
      <header className="run-header"><h2>New training</h2></header>
      <div className="run-form">
        <p className="muted form-intro">Teaches a small model to work like the model in your passing runs. Everything stays on this Mac.</p>
        <div className="field-row">
          <label>Name<input value={currentName} onChange={(event) => setName(event.target.value)} /></label>
          <label>Base model<input list="base-models" value={baseModel} onChange={(event) => setBaseModel(event.target.value)} /></label>
          <datalist id="base-models">{BASE_MODELS.map((model) => <option key={model} value={model} />)}</datalist>
          <label>Times through the examples<input value={passes} onChange={(event) => setPasses(event.target.value)} /></label>
        </div>
        <p className="muted form-intro">Any MLX model on Hugging Face works as the base model, but some need far more memory. Qwen3 fits; Qwen3.5 usually does not.</p>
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
        {otherServer && <p className="warning">A model server is running on this Mac. Stop it first, or training may run out of memory.</p>}
        {problem && <p className="error">{problem}</p>}
        {alreadyTraining && <p className="warning">Another training is running. Stop it or wait for it to finish.</p>}
        <div className="form-actions">
          <button className="primary" disabled={busy || problem != null || alreadyTraining || taskCount < 2} onClick={() => void submit()}>
            {busy ? 'Starting…' : 'Start training'}
          </button>
        </div>
        {error && <p className="error">{error}</p>}
      </div>
    </div>
  );
}
