import { useCallback, useEffect, useState } from 'react';
import type { ServedModel } from '../shared/servedModel';
import type { Training } from '../shared/training';

/** Saved trainings and the model being tested, kept in sync with the main process. */
export function useTrainings() {
  const [trainings, setTrainings] = useState<Training[]>([]);
  const [served, setServed] = useState<ServedModel | null>(null);
  /** Goes up whenever something changed, so open pages know to reload. */
  const [changes, setChanges] = useState(0);

  const refresh = useCallback(async () => {
    const [nextTrainings, nextServed] = await Promise.all([window.training.list(), window.training.served()]);
    setTrainings(nextTrainings);
    setServed(nextServed);
    setChanges((count) => count + 1);
  }, []);

  useEffect(() => {
    void refresh();
    return window.training.onChanged(() => void refresh());
  }, [refresh]);

  return { trainings, served, changes };
}
