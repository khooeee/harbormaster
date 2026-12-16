import { useEffect } from 'react';
import { isMac } from '../../isMac';

/** Where Command + arrow already moves the text cursor. */
const TEXT_FIELDS = 'textarea, select, [contenteditable], input:not([type="checkbox"])';

/** Command + arrow on a Mac and Alt + arrow on Linux, as in web browsers. */
function hasModifier(event: KeyboardEvent): boolean {
  const { metaKey, altKey, ctrlKey, shiftKey } = event;
  return !ctrlKey && !shiftKey && (isMac ? metaKey && !altKey : altKey && !metaKey);
}

/** Goes back with the left arrow and forward with the right one, except while typing. */
export function useHistoryShortcuts(back: () => void, forward: () => void) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!hasModifier(event) || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
      if (event.target instanceof Element && event.target.closest(TEXT_FIELDS)) return;
      event.preventDefault();
      if (event.key === 'ArrowLeft') back();
      else forward();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [back, forward]);
}
