import { useEffect, useRef, useState } from 'react';
import type { DatasetGroup } from '../../../shared/datasetGroup';
import type { RunPreset } from '../../../shared/runPreset';
import type { ModelVariant, ServedModel } from '../../../shared/servedModel';
import { servedModelPreset } from '../../../shared/servedModelPreset';
import { testResults } from '../../../shared/testResults';
import type { Training } from '../../../shared/training';
import { errorText } from '../../errorText';
import { TestResults } from './TestResults';

/** Starts the trained or original model, then opens New run with it filled in. */
export function TestModel({
  training,
  groups,
  served,
  onTest,
  onOpenJob,
}: {
  training: Training;
  groups: DatasetGroup[];
  served: ServedModel | null;
  onTest: (datasetKey: string, preset: RunPreset) => void;
  onOpenJob: (path: string) => void;
}) {
  const trainedOn = new Set(training.datasets.map((dataset) => dataset.key));
  const [chosenKey, setChosenKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const key = chosenKey ?? (groups.find((group) => !trainedOn.has(group.key)) ?? groups[0])?.key ?? '';
  const mine = served?.trainingId === training.id ? served : null;
  const starting = served?.status === 'starting';

  // Loading takes a while, so do not pull the user out of a page they opened meanwhile.
  const open = useRef(true);
  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
    };
  }, []);

  const test = async (variant: ModelVariant) => {
    setError(null);
    try {
      const preset = servedModelPreset(await window.training.serve(training.id, variant));
      if (open.current) onTest(key, preset);
    } catch (err) {
      setError(errorText(err));
    }
  };
  const stop = async () => {
    setError(null);
    await window.training.stopServing().catch((err: unknown) => setError(errorText(err)));
  };
  const label = (variant: ModelVariant, text: string) => (starting && mine?.variant === variant ? 'Starting model…' : text);

  return (
    <section className="test-model">
      <h3>Test</h3>
      {training.remote && <p className="muted">The model runs on {training.remote.host}. Test prompts go there over SSH.</p>}
      <div className="test-controls">
        <label>Test on
          <select value={key} onChange={(event) => setChosenKey(event.target.value)}>
            {groups.map((group) => <option key={group.key} value={group.key}>{group.name}</option>)}
          </select>
        </label>
        <button className="primary" disabled={!key || starting} onClick={() => void test('trained')}>{label('trained', 'Test model')}</button>
        <button disabled={!key || starting} onClick={() => void test('original')}>{label('original', 'Test original')}</button>
      </div>
      {trainedOn.has(key) && <p className="warning">This model trained on this dataset, so its score will look better than it really is.</p>}
      {mine && (
        <p className="muted serving">
          {mine.variant === 'trained' ? 'The trained model' : 'The original model'} is {mine.status === 'ready' ? 'running and using memory.' : 'starting.'}
          <button onClick={() => void stop()}>Stop model</button>
        </p>
      )}
      {error && <p className="error">{error}</p>}
      <TestResults results={testResults(training, groups)} onOpenJob={onOpenJob} />
    </section>
  );
}
