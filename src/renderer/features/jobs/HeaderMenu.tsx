import { useEffect, useRef, useState } from 'react';

export function HeaderMenu({ label, onSelect }: { label: string; onSelect: () => void }) {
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
          <button
            onClick={() => {
              setOpen(false);
              onSelect();
            }}
          >
            {label}
          </button>
        </div>
      )}
    </div>
  );
}
