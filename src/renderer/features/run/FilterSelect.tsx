import { useId, useRef, useState, type KeyboardEvent } from 'react';

interface FilterSelectOption {
  value: string;
  label: string;
}

/** A dropdown with a filter box, for lists too long to scan. */
export function FilterSelect({
  label,
  filterLabel,
  options,
  value,
  onChange,
}: {
  label: string;
  filterLabel: string;
  options: FilterSelectOption[];
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const id = useId();

  const needle = query.trim().toLowerCase();
  const matches = options.filter((option) => option.label.toLowerCase().includes(needle));

  const show = () => {
    setQuery('');
    setActiveIndex(Math.max(0, options.findIndex((option) => option.value === value)));
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };
  const choose = (option: FilterSelectOption) => {
    onChange(option.value);
    close();
  };
  const onFilterKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown') setActiveIndex(Math.max(0, Math.min(activeIndex + 1, matches.length - 1)));
    else if (event.key === 'ArrowUp') setActiveIndex(Math.max(0, activeIndex - 1));
    else if (event.key === 'Escape') close();
    else if (event.key === 'Enter') { if (matches[activeIndex]) choose(matches[activeIndex]); }
    else return;
    event.preventDefault();
  };

  return (
    <div
      className="field filter-select"
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
    >
      <span id={`${id}-label`}>{label}</span>
      <button
        ref={triggerRef}
        id={`${id}-trigger`}
        className="filter-select-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${id}-label ${id}-trigger`}
        onClick={() => (open ? close() : show())}
      >
        <span>{options.find((option) => option.value === value)?.label ?? value}</span>
        <span aria-hidden>▾</span>
      </button>
      {open && (
        <div className="filter-select-dropdown">
          <input
            autoFocus
            role="combobox"
            aria-label={filterLabel}
            aria-expanded
            aria-controls={`${id}-list`}
            aria-activedescendant={matches[activeIndex] && `${id}-${activeIndex}`}
            placeholder={filterLabel}
            value={query}
            onChange={(event) => { setQuery(event.target.value); setActiveIndex(0); }}
            onKeyDown={onFilterKeyDown}
          />
          {/* Keeps focus in the filter box, so the dropdown stays open until the click lands. */}
          <ul id={`${id}-list`} role="listbox" aria-labelledby={`${id}-label`} onMouseDown={(event) => event.preventDefault()}>
            {matches.map((option, index) => (
              <li
                key={option.value}
                id={`${id}-${index}`}
                ref={index === activeIndex ? (node) => { node?.scrollIntoView({ block: 'nearest' }); } : undefined}
                role="option"
                aria-selected={option.value === value}
                className={index === activeIndex ? 'active' : ''}
                onClick={() => choose(option)}
              >
                {option.label}
              </li>
            ))}
          </ul>
          {matches.length === 0 && <p className="muted">No matches.</p>}
        </div>
      )}
    </div>
  );
}
