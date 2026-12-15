import { useEffect, useMemo, useState } from 'react';
import type { AppPaths } from '../../../shared/appPaths';
import type { DatasetGroup } from '../../../shared/datasetGroup';
import { datasetSlug } from '../../../shared/datasetSlug';
import { defaultRunTarget } from '../../../shared/defaultRunTarget';
import type { RunRequest } from '../../../shared/runRequest';
import { RegistryPicker } from '../registry/RegistryPicker';

const MODEL_INFO = '{"max_input_tokens":57344,"max_output_tokens":8192,"input_cost_per_token":0,"output_cost_per_token":0}';

export function RunPanel({
  group,
  onStart,
  onClose,
}: {
  /** The dataset to run, or null to choose one in the form. */
  group: DatasetGroup | null;
  onStart: (request: RunRequest) => Promise<void>;
  onClose: () => void;
}) {
  const [paths, setPaths] = useState<AppPaths | null>(null);
  const [target] = useState(() => defaultRunTarget(group));
  const [mode, setMode] = useState(target.mode);
  const [dataset, setDataset] = useState(target.dataset);
  const [taskPath, setTaskPath] = useState(target.path);
  const [taskLimit, setTaskLimit] = useState('20');
  const [concurrency, setConcurrency] = useState('2');
  const [agent, setAgent] = useState('terminus-2');
  const [model, setModel] = useState('openai/qwen4-35b');
  const [apiBase, setApiBase] = useState('http://localhost:9931/v1');
  const [apiKey, setApiKey] = useState('dummy');
  const [modelInfo, setModelInfo] = useState(MODEL_INFO);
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
        <h2>New run{group ? ` · ${group.name}` : ''}</h2>
        <button onClick={onClose}>Close</button>
      </header>
      <div className="run-form">
        <div className="field-row">
          {!group && (
            <label>Source
              <select value={mode} onChange={(event) => setMode(event.target.value as RunRequest['mode'])}>
                <option value="dataset">Registry dataset</option>
                <option value="path">Local path</option>
              </select>
            </label>
          )}
          {mode === 'dataset' && group && (
            <label>Dataset<input value={dataset} onChange={(event) => setDataset(event.target.value)} placeholder="humanevalfix@1.0" /></label>
          )}
          {mode === 'path' && (
            <label>Task path<input value={taskPath} onChange={(event) => setTaskPath(event.target.value)} placeholder="/path/to/task-or-dataset" /></label>
          )}
        </div>
        {mode === 'dataset' && !group && <RegistryPicker value={dataset} onChange={setDataset} />}
        <div className="field-row">
          <label>Max tasks (blank = all)<input value={taskLimit} onChange={(event) => setTaskLimit(event.target.value)} placeholder="all" /></label>
          <label>Concurrency<input value={concurrency} onChange={(event) => setConcurrency(event.target.value)} /></label>
          <label>Agent<input value={agent} onChange={(event) => setAgent(event.target.value)} /></label>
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
