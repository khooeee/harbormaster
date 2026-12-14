import assert from 'node:assert/strict';
import test from 'node:test';
import { datasetSlug } from './datasetSlug.ts';
import { formatDuration } from './formatDuration.ts';

test('datasetSlug strips version and unsafe chars', () => {
  assert.equal(datasetSlug('terminal-bench-sample@2.0'), 'terminal-bench-sample');
  assert.equal(datasetSlug('My Dataset/Name'), 'My-Dataset-Name');
});

test('formatDuration formats ranges', () => {
  assert.equal(formatDuration(null), '—');
  assert.equal(formatDuration(500), '500ms');
  assert.equal(formatDuration(65_000), '1.1m');
});
