import { useEffect, useRef, useState } from 'react';

export interface HeaderMenuItem {
  label: string;
  onSelect: () => void;
}

export function HeaderMenu({ items }: { items: HeaderMenuItem[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [open]);

  return (
    <div className="header-menu" ref={ref}>
      <button aria-label="More actions" aria-expanded={open} onClick={() => setOpen((value) => !value)}>⋯</button>
      {open && (
        <div className="header-menu-dropdown">
          {items.map((item) => (
            <button
              key={item.label}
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
