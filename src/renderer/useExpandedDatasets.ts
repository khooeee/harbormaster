import { useCallback, useState } from 'react';
import type { DatasetGroup } from '../shared/datasetGroup';

/** Which datasets show their runs in the sidebar. The most recently run one starts open. */
export function useExpandedDatasets(groups: DatasetGroup[]) {
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  // Pinned on first load, so a newer run elsewhere does not collapse it.
  const [initialKey, setInitialKey] = useState<string | null>(null);
  if (initialKey == null && groups[0]) setInitialKey(groups[0].key);
  const isExpanded = (key: string) => overrides[key] ?? key === initialKey;
  const setExpanded = useCallback((key: string, expanded: boolean) => {
    setOverrides((current) => ({ ...current, [key]: expanded }));
  }, []);
  return { isExpanded, setExpanded };
}
