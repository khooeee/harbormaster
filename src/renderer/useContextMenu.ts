import { useCallback, useState } from 'react';
import type { ContextMenuItem } from './ContextMenu';

export interface ContextMenuState {
  x: number;
  y: number;
  items: ContextMenuItem[];
}

/** Tracks the open right-click menu so rows can share one implementation. */
export function useContextMenu() {
  const [menu, setMenu] = useState<ContextMenuState | null>(null);

  const openMenu = useCallback((event: React.MouseEvent, items: ContextMenuItem[]) => {
    if (items.length === 0) return;
    event.preventDefault();
    event.stopPropagation();
    setMenu({ x: event.clientX, y: event.clientY, items });
  }, []);

  const closeMenu = useCallback(() => setMenu(null), []);

  return { menu, openMenu, closeMenu };
}
