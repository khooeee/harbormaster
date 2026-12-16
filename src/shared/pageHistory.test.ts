import assert from 'node:assert/strict';
import test from 'node:test';
import { forgetPages, replacePage, stepPage, visitPage, type PageHistory } from './pageHistory.ts';

const start: PageHistory<string> = { pages: [null], index: 0 };
const isRun = (page: string) => page.startsWith('run-');

test('visitPage keeps the default page it was opened from', () => {
  assert.deepEqual(visitPage(start, 'runs', 'run-1'), { pages: ['runs', 'run-1'], index: 1 });
});

test('visitPage ignores the page already on screen', () => {
  assert.equal(visitPage(start, 'runs', 'runs'), start);
});

test('back then forward returns to the same page', () => {
  const opened = visitPage(start, 'runs', 'run-1');
  const back = stepPage(opened, -1);
  assert.equal(back.pages[back.index], 'runs');
  assert.deepEqual(stepPage(back, 1), opened);
});

test('stepPage stops at either end', () => {
  assert.equal(stepPage(start, -1).index, 0);
  assert.equal(stepPage(start, 1).index, 0);
});

test('visitPage drops the pages ahead', () => {
  const back = stepPage(visitPage(start, 'runs', 'run-1'), -1);
  assert.deepEqual(visitPage(back, 'runs', 'run-2'), { pages: ['runs', 'run-2'], index: 1 });
});

test('replacePage adds no step', () => {
  assert.deepEqual(replacePage({ pages: ['runs', 'run-1'], index: 0 }, 'tasks'), { pages: ['tasks', 'run-1'], index: 0 });
});

test('forgetPages shows the page before a deleted one', () => {
  assert.deepEqual(forgetPages({ pages: ['runs', 'run-1'], index: 1 }, isRun), { pages: ['runs'], index: 0 });
});

test('forgetPages keeps the page on screen and merges repeats', () => {
  const history = { pages: ['runs', 'run-1', 'runs', 'training'], index: 2 };
  assert.deepEqual(forgetPages(history, isRun), { pages: ['runs', 'training'], index: 0 });
});

test('forgetPages falls back to the default page', () => {
  assert.deepEqual(forgetPages({ pages: ['run-1'], index: 0 }, isRun), start);
});
