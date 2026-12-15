import { useEffect, useState } from 'react';
import type { DatasetVersion } from '../../../shared/datasetVersion';

/** Published versions of a registry dataset. Empty until they load, or if they cannot be. */
export function useDatasetVersions(dataset: string) {
  const [versions, setVersions] = useState<DatasetVersion[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    setVersions([]);
    setFailed(false);
    window.harbor.listDatasetVersions(dataset).then(
      (next) => { if (current) setVersions(next); },
      () => { if (current) setFailed(true); },
    );
    return () => { current = false; };
  }, [dataset]);

  return { versions, failed };
}
