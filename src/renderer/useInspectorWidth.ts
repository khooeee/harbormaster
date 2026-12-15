import { useCallback, useEffect, useState } from 'react';
import { clampInspectorWidth, INSPECTOR_DEFAULT_WIDTH } from '../shared/inspectorWidth';

export function useInspectorWidth(): [number, (width: number) => void] {
  const [width, setWidth] = useState(INSPECTOR_DEFAULT_WIDTH);

  useEffect(() => {
    let cancelled = false;
    void window.harbor.getEphemeral().then((state) => {
      if (!cancelled && typeof state.inspectorWidth === 'number') {
        setWidth(clampInspectorWidth(state.inspectorWidth));
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const resize = useCallback((next: number) => {
    const clamped = clampInspectorWidth(next);
    setWidth(clamped);
    void window.harbor.updateEphemeral({ inspectorWidth: clamped });
  }, []);
  return [width, resize];
}
