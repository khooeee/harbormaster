export function PanelResizer({
  width,
  onResize,
  defaultWidth,
  invert = false,
  plain = false,
}: {
  width: number;
  onResize: (width: number) => void;
  defaultWidth: number;
  invert?: boolean;
  /** Keep the border plain instead of turning blue on hover. */
  plain?: boolean;
}) {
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
    };
    document.body.classList.add('resizing');
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };
  return (
    <div
      className={`resizer${plain ? ' plain' : ''}`}
      role="separator"
      aria-orientation="vertical"
      onMouseDown={onMouseDown}
      onDoubleClick={() => onResize(defaultWidth)}
    />
  );
}
