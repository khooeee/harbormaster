import { useCallback, useEffect, useState } from 'react';
import { clampSidebarWidth, SIDEBAR_DEFAULT_WIDTH } from '../shared/sidebarWidth';

export function useSidebarWidth(): [number, (width: number) => void] {
  const [width, setWidth] = useState(SIDEBAR_DEFAULT_WIDTH);

  useEffect(() => {
    let cancelled = false;
    void window.harbor.getEphemeral().then((state) => {
      if (!cancelled && typeof state.sidebarWidth === 'number') {
        setWidth(clampSidebarWidth(state.sidebarWidth));
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const resize = useCallback((next: number) => {
    const clamped = clampSidebarWidth(next);
    setWidth(clamped);
    void window.harbor.updateEphemeral({ sidebarWidth: clamped });
  }, []);
  return [width, resize];
}
