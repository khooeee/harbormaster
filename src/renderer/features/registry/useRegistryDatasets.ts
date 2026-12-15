import { useCallback, useEffect, useState } from 'react';
import type { RegistryDataset } from '../../../shared/registryDataset';

/** Registry datasets from the main process. A failed refresh keeps the list already shown. */
export function useRegistryDatasets() {
  const [datasets, setDatasets] = useState<RegistryDataset[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async (refresh: boolean) => {
    setLoading(true);
    setFailed(false);
    try {
      setDatasets(await window.harbor.listRegistryDatasets(refresh));
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(false);
  }, [load]);

  return { datasets, loading, failed, refresh: () => void load(true) };
}
