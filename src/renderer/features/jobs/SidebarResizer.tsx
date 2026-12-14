import { SIDEBAR_DEFAULT_WIDTH } from '../../../shared/sidebarWidth';

export function SidebarResizer({ width, onResize }: { width: number; onResize: (width: number) => void }) {
  const onMouseDown = (event: React.MouseEvent) => {
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = width;
    const onMove = (move: MouseEvent) => onResize(startWidth + move.clientX - startX);
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      document.body.classList.remove('resizing');
    };
    document.body.classList.add('resizing');
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };
  return (
    <div
      className="resizer"
      role="separator"
      aria-orientation="vertical"
      onMouseDown={onMouseDown}
      onDoubleClick={() => onResize(SIDEBAR_DEFAULT_WIDTH)}
    />
  );
}
