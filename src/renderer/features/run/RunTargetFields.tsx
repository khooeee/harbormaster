import type { RunRequest } from '../../../shared/runRequest';
import { RegistryPicker } from '../registry/RegistryPicker';
import { VersionField } from './VersionField';

type RunTarget = Pick<RunRequest, 'mode' | 'dataset' | 'path'>;

/** What to run. A fixed target only lets its registry version change. */
export function RunTargetFields({
  target,
  fixed,
  onChange,
}: {
  target: RunTarget;
  fixed: boolean;
  onChange: (target: RunTarget) => void;
}) {
  const { mode, dataset, path } = target;

  if (fixed && mode === 'path') {
    return <div className="field">Task path<span className="field-value">{path}</span></div>;
  }
  if (fixed) {
    const [name, version = ''] = dataset.split('@');
    return (
      <div className="field-row">
        <div className="field">Dataset<span className="field-value">{name}</span></div>
        <VersionField
          dataset={name}
          value={version}
          onChange={(next) => onChange({ ...target, dataset: next ? `${name}@${next}` : name })}
        />
      </div>
    );
  }
  const [name, version = ''] = dataset.split('@');
  return (
    <>
      <div className="field-row">
        <label>Source
          <select value={mode} onChange={(event) => onChange({ ...target, mode: event.target.value as RunRequest['mode'] })}>
            <option value="dataset">Registry dataset</option>
            <option value="path">Local path</option>
          </select>
        </label>
        {mode === 'path' && (
          <label>Task path<input value={path} onChange={(event) => onChange({ ...target, path: event.target.value })} placeholder="/path/to/task-or-dataset" /></label>
        )}
      </div>
      {mode === 'dataset' && (
        <>
          <RegistryPicker value={name} onChange={(next) => onChange({ ...target, dataset: next })} />
          {name && (
            <VersionField
              dataset={name}
              value={version}
              onChange={(next) => onChange({ ...target, dataset: next ? `${name}@${next}` : name })}
            />
          )}
        </>
      )}
    </>
  );
}
