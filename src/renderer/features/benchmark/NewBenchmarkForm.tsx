import { useEffect, useState } from 'react';
import type { CliResult, InitBenchmarkRequest } from '../../../shared/benchmark';
import { datasetSlug } from '../../../shared/datasetSlug';

const NAME_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._-]*\/[a-zA-Z0-9][a-zA-Z0-9._-]*$/;

export function NewBenchmarkForm({
  benchmarksRoot,
  onSubmit,
  onCancel,
}: {
  benchmarksRoot: string;
  onSubmit: (request: InitBenchmarkRequest) => Promise<CliResult>;
  onCancel: () => void;
}) {
  const [kind, setKind] = useState<'dataset' | 'task'>('dataset');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [locationTouched, setLocationTouched] = useState(false);
  const [withMetric, setWithMetric] = useState(false);
  const [steps, setSteps] = useState('');
  const [noPytest, setNoPytest] = useState(false);
  const [noSolution, setNoSolution] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const shortName = name.includes('/') ? name.split('/').pop() ?? '' : '';
  const suggested = kind === 'dataset' ? `${benchmarksRoot}/${datasetSlug(shortName || name)}` : benchmarksRoot;

  useEffect(() => {
    if (!locationTouched) setLocation(suggested);
  }, [suggested, locationTouched]);

  const submit = async () => {
    setError(null);
    if (!NAME_PATTERN.test(name.trim())) return setError('Name must be in org/name format.');
    if (!location.trim()) return setError('Location is required.');
    const request: InitBenchmarkRequest = {
      kind,
      name: name.trim(),
      description: description.trim(),
      location: location.trim(),
      withMetric,
      steps: steps.trim() ? Number.parseInt(steps, 10) : null,
      noPytest,
      noSolution,
    };
    setBusy(true);
    try {
      await onSubmit(request);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="run-form"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <div className="field-row">
        <label>Kind
          <select value={kind} onChange={(event) => setKind(event.target.value as 'dataset' | 'task')}>
            <option value="dataset">Dataset</option>
            <option value="task">Single task</option>
          </select>
        </label>
        <label>Name<input value={name} onChange={(event) => setName(event.target.value)} placeholder="org/name" /></label>
        <label>Location<input value={location} onChange={(event) => { setLocation(event.target.value); setLocationTouched(true); }} /></label>
      </div>
      <label>Description<input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Optional" /></label>
      {kind === 'dataset' ? (
        <label className="checkbox"><input type="checkbox" checked={withMetric} onChange={(event) => setWithMetric(event.target.checked)} /> Include metric.py template</label>
      ) : (
        <div className="field-row">
          <label>Steps<input value={steps} onChange={(event) => setSteps(event.target.value)} placeholder="0 = single-step" /></label>
          <label className="checkbox"><input type="checkbox" checked={noPytest} onChange={(event) => setNoPytest(event.target.checked)} /> No pytest template</label>
          <label className="checkbox"><input type="checkbox" checked={noSolution} onChange={(event) => setNoSolution(event.target.checked)} /> No solution template</label>
        </div>
      )}
      <div className="form-actions">
        <button type="button" onClick={onCancel}>Cancel</button>
        <button className="primary" disabled={busy} type="submit">{busy ? 'Creating…' : 'Create benchmark'}</button>
      </div>
      {kind === 'task' && <p className="muted">A task is created at &lt;location&gt;/&lt;name&gt;.</p>}
      {error && <p className="error">{error}</p>}
    </form>
  );
}
