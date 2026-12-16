import { useState } from 'react';

export function PanelResizer({
  width,
  onResize,
  defaultWidth,
  invert = false,
}: {
  width: number;
  onResize: (width: number) => void;
  defaultWidth: number;
  invert?: boolean;
}) {
  const [dragging, setDragging] = useState(false);
  const onMouseDown = (event: React.MouseEvent) => {
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = width;
    const onMove = (move: MouseEvent) => {
      const delta = move.clientX - startX;
      onResize(startWidth + (invert ? -delta : delta));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      document.body.classList.remove('resizing');
      setDragging(false);
    };
    document.body.classList.add('resizing');
    setDragging(true);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };
  return (
    <div
      className={`resizer ${dragging ? 'dragging' : ''}`}
      role="separator"
      aria-orientation="vertical"
      onMouseDown={onMouseDown}
      onDoubleClick={() => onResize(defaultWidth)}
    />
  );
}
