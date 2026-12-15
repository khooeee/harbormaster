import { datasetVersionLabel } from '../../../shared/datasetVersionLabel';
import { FilterSelect } from './FilterSelect';
import { useDatasetVersions } from './useDatasetVersions';

/** Longer lists get a filter box. */
const MAX_PLAIN_VERSIONS = 10;

/** Chooses a registry dataset's version, or shows it as text when there is nothing to choose. */
export function VersionField({
  dataset,
  value,
  onChange,
}: {
  dataset: string;
  /** Version, tag, or revision, or empty for the latest. */
  value: string;
  onChange: (version: string) => void;
}) {
  const { versions, failed } = useDatasetVersions(dataset);
  const selected = versions.find((version) => version.ref === value || version.tags.includes(value));
  const isUnlisted = value !== '' && !selected;

  if (versions.length === 0 || (versions.length === 1 && !isUnlisted)) {
    return (
      <div className="field">
        Version
        <span className="field-value">
          {versions[0] ? datasetVersionLabel(versions[0]) : value || 'Latest'}
          {failed && <span className="muted"> · Couldn’t load other versions</span>}
        </span>
      </div>
    );
  }

  const options = [
    { value: '', label: 'Latest' },
    ...(isUnlisted ? [{ value, label: value }] : []),
    ...versions.map((version) => ({ value: version.ref, label: datasetVersionLabel(version) })),
  ];
  const selectedValue = selected?.ref ?? value;

  if (versions.length > MAX_PLAIN_VERSIONS) {
    return <FilterSelect label="Version" filterLabel="Filter versions" options={options} value={selectedValue} onChange={onChange} />;
  }
  return (
    <label>Version
      <select value={selectedValue} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
}
