import assert from 'node:assert/strict';
import test from 'node:test';
import { clampInspectorWidth } from './inspectorWidth.ts';

test('clampInspectorWidth clamps to bounds and rounds', () => {
  assert.equal(clampInspectorWidth(100), 320);
  assert.equal(clampInspectorWidth(500.4), 500);
  assert.equal(clampInspectorWidth(900), 800);
  assert.equal(clampInspectorWidth(Number.NaN), 480);
});
