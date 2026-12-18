import type { DatasetSource } from '../../../shared/datasetSource';
import type { DatasetVersion } from '../../../shared/datasetVersion';
import { hubVersionUrl } from '../../../shared/hubVersionUrl';

function shortVersion(version: string | null): string {
  if (!version) return '—';
  return version.startsWith('sha256:') ? version.slice(7, 15) : version;
}

/** The dataset version a run used, linked to its Harbor Hub page when Hub lists it. */
export function RunVersionCell({ source, versions }: { source: DatasetSource; versions: DatasetVersion[] }) {
  const label = shortVersion(source.version);
  const url = hubVersionUrl(source.name, source.version, versions);
  if (!url) return <td>{label}</td>;
  return (
    <td>
      <a className="link" href={url} target="_blank" rel="noreferrer" title={`Open on Harbor Hub\n${url}`} onClick={(event) => event.stopPropagation()}>
        {label}
      </a>
    </td>
  );
}
