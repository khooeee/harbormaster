import { useCallback, useState } from 'react';
import { clampSidebarWidth, SIDEBAR_DEFAULT_WIDTH } from '../shared/sidebarWidth';

const STORAGE_KEY = 'harbormaster.sidebarWidth';

function loadWidth(): number {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw == null ? SIDEBAR_DEFAULT_WIDTH : clampSidebarWidth(Number(raw));
  } catch {
    return SIDEBAR_DEFAULT_WIDTH;
  }
}

export function useSidebarWidth(): [number, (width: number) => void] {
  const [width, setWidth] = useState(loadWidth);
  const resize = useCallback((next: number) => {
    const clamped = clampSidebarWidth(next);
    setWidth(clamped);
    try {
      window.localStorage.setItem(STORAGE_KEY, String(clamped));
    } catch {
      // localStorage may be unavailable; resizing still works for the session.
    }
  }, []);
  return [width, resize];
}
