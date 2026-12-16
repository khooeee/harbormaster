import { useCallback, useEffect, useState } from 'react';
import { clampRunsWidth, RUNS_DEFAULT_WIDTH } from '../shared/runsWidth';

export function useRunsWidth(): [number, (width: number) => void] {
  const [width, setWidth] = useState(RUNS_DEFAULT_WIDTH);

  useEffect(() => {
    let cancelled = false;
    void window.harbor.getEphemeral().then((state) => {
      if (!cancelled && typeof state.runsWidth === 'number') {
        setWidth(clampRunsWidth(state.runsWidth));
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const resize = useCallback((next: number) => {
    const clamped = clampRunsWidth(next);
    setWidth(clamped);
    void window.harbor.updateEphemeral({ runsWidth: clamped });
  }, []);
  return [width, resize];
}
