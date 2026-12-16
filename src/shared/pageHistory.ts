/** Visited pages, oldest first. A null page is the default one. */
export interface PageHistory<Page> {
  pages: (Page | null)[];
  index: number;
}

const isSame = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Opens `next` after `current`, the page on screen, and drops the pages ahead of it. */
export function visitPage<Page>(history: PageHistory<Page>, current: Page | null, next: Page): PageHistory<Page> {
  if (isSame(current, next)) return history;
  const pages = [...history.pages.slice(0, history.index), current, next];
  return { pages, index: pages.length - 1 };
}

/** Changes the page on screen without adding a step. */
export function replacePage<Page>(history: PageHistory<Page>, page: Page): PageHistory<Page> {
  return { ...history, pages: history.pages.with(history.index, page) };
}

/** Moves back (-1) or forward (1), stopping at either end. */
export function stepPage<Page>(history: PageHistory<Page>, step: -1 | 1): PageHistory<Page> {
  const index = Math.max(0, Math.min(history.index + step, history.pages.length - 1));
  return { ...history, index };
}

/** Drops pages that no longer exist. If the page on screen is one of them, the page before it shows. */
export function forgetPages<Page>(history: PageHistory<Page>, isGone: (page: Page) => boolean): PageHistory<Page> {
  const pages: (Page | null)[] = [];
  let index = 0;
  history.pages.forEach((page, position) => {
    const gone = page !== null && isGone(page);
    // Dropping a page can leave the same page twice in a row, which would make Back look broken.
    if (!gone && !isSame(page, pages.at(-1))) pages.push(page);
    if (position === history.index) index = Math.max(0, pages.length - 1);
  });
  return pages.length > 0 ? { pages, index } : { pages: [null], index: 0 };
}
