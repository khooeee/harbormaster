import { isMac } from '../../isMac';
import { useHistoryShortcuts } from './useHistoryShortcuts';

const MODIFIER = isMac ? '⌘' : 'Alt+';

function ArrowButton({ label, shortcut, path, disabled, onClick }: { label: string; shortcut: string; path: string; disabled: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} title={`${label} (${MODIFIER}${shortcut})`} disabled={disabled} onClick={onClick}>
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={path} />
      </svg>
    </button>
  );
}

/** Back and forward buttons above every page. */
export function HistoryBar({
  canGoBack,
  canGoForward,
  onBack,
  onForward,
}: {
  canGoBack: boolean;
  canGoForward: boolean;
  onBack: () => void;
  onForward: () => void;
}) {
  useHistoryShortcuts(onBack, onForward);
  return (
    <nav className="history-bar" aria-label="History">
      <ArrowButton label="Back" shortcut="←" path="M10 3 5 8l5 5" disabled={!canGoBack} onClick={onBack} />
      <ArrowButton label="Forward" shortcut="→" path="m6 3 5 5-5 5" disabled={!canGoForward} onClick={onForward} />
    </nav>
  );
}
