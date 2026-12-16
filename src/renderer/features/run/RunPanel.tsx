import { useEffect, useMemo, useState } from 'react';
import type { AppPaths } from '../../../shared/appPaths';
import type { DatasetGroup } from '../../../shared/datasetGroup';
import { datasetSlug } from '../../../shared/datasetSlug';
import { defaultRunTarget } from '../../../shared/defaultRunTarget';
import type { RunPreset } from '../../../shared/runPreset';
import type { RunRequest } from '../../../shared/runRequest';
import { FilterSelect } from './FilterSelect';
import { RunTargetFields } from './RunTargetFields';
import { HARBOR_AGENTS } from './harborAgents';

const MODEL_INFO = '{"max_input_tokens":57344,"max_output_tokens":8192,"input_cost_per_token":0,"output_cost_per_token":0}';
const AGENT_OPTIONS = HARBOR_AGENTS.map((name) => ({ value: name, label: name }));

export function RunPanel({
  group,
  preset,
  onStart,
}: {
  /** The dataset to run, or null to choose one in the form. */
  group: DatasetGroup | null;
  /** Model settings to start with instead of the usual ones. */
  preset?: RunPreset;
  onStart: (request: RunRequest) => Promise<void>;
}) {
  const [paths, setPaths] = useState<AppPaths | null>(null);
  const [target, setTarget] = useState(() => defaultRunTarget(group));
  // Runs saved without a dataset or path leave nothing to fix the form to.
  const [fixed] = useState(group != null && Boolean(target.dataset || target.path));
  const { mode, dataset, path: taskPath } = target;
  const [taskLimit, setTaskLimit] = useState('20');
  const [attempts, setAttempts] = useState('1');
  const [concurrency, setConcurrency] = useState('2');
  const [agent, setAgent] = useState(preset?.agent ?? 'terminus-2');
  const [model, setModel] = useState(preset?.model ?? 'openai/qwen4-35b');
  const [apiBase, setApiBase] = useState(preset?.apiBase ?? 'http://localhost:9931/v1');
  const [apiKey, setApiKey] = useState('dummy');
  const [modelInfo, setModelInfo] = useState(preset?.modelInfo ?? MODEL_INFO);
  const [dockerPlatform, setDockerPlatform] = useState(true);
  const [jobsDir, setJobsDir] = useState('');
  const [jobsDirTouched, setJobsDirTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void window.harbor.getPaths().then(setPaths);
  }, []);

  const suggestedJobsDir = useMemo(() => {
    if (!paths) return '';
    let source = dataset;
    if (mode === 'path') {
      const parts = taskPath.split('/');
      const rootIndex = parts.findIndex((part) => part === 'samples' || part === 'datasets');
      source = rootIndex >= 0 && parts[rootIndex + 1]
        ? parts[rootIndex + 1]
        : parts.filter(Boolean).pop() ?? 'custom';
    }
    return `${paths.datasetsRoot}/${datasetSlug(source)}/jobs`;
  }, [paths, mode, dataset, taskPath]);

  useEffect(() => {
    if (!jobsDirTouched) setJobsDir(suggestedJobsDir);
  }, [suggestedJobsDir, jobsDirTouched]);

  const loadLocalPreset = () => {
    setAgent('terminus-2');
    setModel('openai/qwen4-35b');
    setApiBase('http://localhost:9931/v1');
    setApiKey('dummy');
    setModelInfo(MODEL_INFO);
    setDockerPlatform(true);
    setConcurrency('2');
  };

  const pickJobsDir = async () => {
    const picked = await window.harbor.pickFolder(jobsDir || paths?.datasetsRoot);
    if (picked) {
      setJobsDir(picked);
      setJobsDirTouched(true);
    }
  };

  const submit = async () => {
    setError(null);
    if (mode === 'dataset' && !dataset.trim()) return setError('Choose a dataset.');
    if (mode === 'path' && !taskPath.trim()) return setError('Task path is required.');
    if (!jobsDir.trim()) return setError('Jobs directory is required.');
    try {
      if (modelInfo.trim()) JSON.parse(modelInfo);
    } catch {
      return setError('model_info must be valid JSON.');
    }
    const request: RunRequest = {
      mode,
      dataset: mode === 'dataset' ? dataset.trim() : '',
      path: mode === 'path' ? taskPath.trim() : '',
      taskLimit: taskLimit.trim() ? Number.parseInt(taskLimit, 10) : null,
      attempts: Math.max(1, Number.parseInt(attempts, 10) || 1),
      concurrency: Number.parseInt(concurrency, 10) || 1,
      agent,
      model,
      apiBase,
      apiKey,
      modelInfo,
      dockerPlatform,
      jobsDir: jobsDir.trim(),
    };
    setBusy(true);
    try {
      await onStart(request);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="run-panel">
      <header className="run-header">
        <h2>New run</h2>
      </header>
      <div className="run-form">
        <RunTargetFields target={target} fixed={fixed} onChange={setTarget} />
        <div className="field-row">
          <label>Max tasks (blank = all)<input value={taskLimit} onChange={(event) => setTaskLimit(event.target.value)} placeholder="all" /></label>
          <label title="More attempts give a steadier score, and more examples to train a model on.">Attempts per task<input value={attempts} onChange={(event) => setAttempts(event.target.value)} /></label>
          <label>Concurrency<input value={concurrency} onChange={(event) => setConcurrency(event.target.value)} /></label>
          <FilterSelect label="Agent" filterLabel="Filter agents" options={AGENT_OPTIONS} value={agent} onChange={setAgent} />
          <label>Model<input value={model} onChange={(event) => setModel(event.target.value)} /></label>
        </div>
        <div className="field-row">
          <label>API base<input value={apiBase} onChange={(event) => setApiBase(event.target.value)} /></label>
          <label>API key<input value={apiKey} onChange={(event) => setApiKey(event.target.value)} /></label>
          <label className="checkbox"><input type="checkbox" checked={dockerPlatform} onChange={(event) => setDockerPlatform(event.target.checked)} /> linux/amd64 Docker</label>
        </div>
        <label>model_info<textarea value={modelInfo} onChange={(event) => setModelInfo(event.target.value)} rows={3} /></label>
        <details className="advanced">
          <summary>Advanced</summary>
          <label>Jobs directory<input value={jobsDir} onChange={(event) => { setJobsDir(event.target.value); setJobsDirTouched(true); }} /></label>
          <button onClick={pickJobsDir}>Choose…</button>
        </details>
        <div className="form-actions">
          <button onClick={loadLocalPreset}>Local qwen4-35b preset</button>
          <button className="primary" disabled={busy} onClick={() => void submit()}>{busy ? 'Starting…' : 'Start run'}</button>
        </div>
        {error && <p className="error">{error}</p>}
      </div>
    </div>
  );
}
