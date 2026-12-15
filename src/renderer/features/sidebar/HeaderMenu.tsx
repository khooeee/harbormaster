import { useEffect, useRef, useState } from 'react';

export interface HeaderMenuItem {
  label: string;
  onSelect: () => void;
}

export function HeaderMenu({ label, icon, items, shortcutKey }: { label: string; icon: string; items: HeaderMenuItem[]; shortcutKey?: string }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!shortcutKey) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === shortcutKey.toLowerCase()) {
        event.preventDefault();
        setActive(0);
        setOpen(true);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [shortcutKey]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActive((index) => (index + 1) % items.length);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActive((index) => (index - 1 + items.length) % items.length);
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        setOpen(false);
        items[active]?.onSelect();
      } else if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, items, active]);

  return (
    <div className="header-menu" ref={ref}>
      <button aria-label={label} title={label} aria-expanded={open} onClick={() => { setActive(0); setOpen((value) => !value); }}>{icon}</button>
      {open && (
        <div className="header-menu-dropdown">
          {items.map((item, index) => (
            <button
              key={item.label}
              className={index === active ? 'active' : ''}
              onMouseEnter={() => setActive(index)}
              onClick={() => {
                setOpen(false);
                item.onSelect();
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
