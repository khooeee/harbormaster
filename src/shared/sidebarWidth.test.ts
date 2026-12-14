import assert from 'node:assert/strict';
import test from 'node:test';
import { clampSidebarWidth } from './sidebarWidth.ts';

test('clampSidebarWidth clamps to bounds and rounds', () => {
  assert.equal(clampSidebarWidth(100), 220);
  assert.equal(clampSidebarWidth(400.4), 400);
  assert.equal(clampSidebarWidth(900), 560);
  assert.equal(clampSidebarWidth(Number.NaN), 320);
});
