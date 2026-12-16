import { useCallback, useState } from 'react';
import { forgetPages, replacePage, stepPage, visitPage, type PageHistory } from '../../../shared/pageHistory';
import type { View } from '../../view';

/** The page on screen, with the pages behind and ahead of it. `home` shows until a page is opened. */
export function useViewHistory(home: View | null) {
  const [history, setHistory] = useState<PageHistory<View>>({ pages: [null], index: 0 });

  const back = useCallback(() => setHistory((current) => stepPage(current, -1)), []);
  const forward = useCallback(() => setHistory((current) => stepPage(current, 1)), []);

  return {
    view: history.pages[history.index] ?? home,
    canGoBack: history.index > 0,
    canGoForward: history.index < history.pages.length - 1,
    back,
    forward,
    visit: (next: View) => setHistory((current) => visitPage(current, current.pages[current.index] ?? home, next)),
    replace: (next: View) => setHistory((current) => replacePage(current, next)),
    forget: (isGone: (view: View) => boolean) => setHistory((current) => forgetPages(current, isGone)),
  };
}
