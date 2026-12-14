import assert from 'node:assert/strict';
import test from 'node:test';
import { tailText } from './tailText.ts';

test('tailText returns short text unchanged', () => {
  assert.equal(tailText('abc', 10), 'abc');
});

test('tailText keeps the end of long text', () => {
  assert.equal(tailText('abcdef', 3), 'def');
});
