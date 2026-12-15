import assert from 'node:assert/strict';
import test from 'node:test';
import { findRegistryDatasets, type RegistrySort } from './findRegistryDatasets.ts';

const DATASETS = [
  { name: 'swe-bench/swe-bench-verified', description: 'Real GitHub issues.', taskCount: 500, publishedAt: '2026-05-16T00:00:00Z' },
  { name: 'acme/widgets', description: 'Testing software with widgets.', taskCount: 20, publishedAt: '2026-12-01T00:00:00Z' },
  { name: 'acme/gadgets', description: '', taskCount: 20, publishedAt: '2026-03-01T00:00:00Z' },
];

function find(query: string, sort: RegistrySort = 'name'): string[] {
  return findRegistryDatasets(DATASETS, query, sort).map((dataset) => dataset.name);
}

test('searches names and descriptions for every word', () => {
  assert.deepEqual(find('GitHub'), ['swe-bench/swe-bench-verified']);
  assert.deepEqual(find('acme software'), ['acme/widgets']);
  assert.deepEqual(find('acme github'), []);
  assert.equal(find('  ').length, 3);
});

test('ignores punctuation without joining words', () => {
  assert.deepEqual(find('swebench-verified'), ['swe-bench/swe-bench-verified']);
  assert.deepEqual(find('gso'), []);
});

test('puts name matches before description matches', () => {
  const fork = { name: 'acme/fork', description: 'Fork of swe-bench.', taskCount: 900, publishedAt: '2026-12-10T00:00:00Z' };
  assert.deepEqual(
    findRegistryDatasets([...DATASETS, fork], 'swebench', 'published').map((dataset) => dataset.name),
    ['swe-bench/swe-bench-verified', 'acme/fork'],
  );
});

test('a versioned ref matches nothing, so it can be used as typed', () => {
  assert.deepEqual(find('widgets@1.0'), []);
});

test('sorts by name, size, or date', () => {
  assert.deepEqual(find('', 'name'), ['acme/gadgets', 'acme/widgets', 'swe-bench/swe-bench-verified']);
  assert.deepEqual(find('', 'tasks'), ['swe-bench/swe-bench-verified', 'acme/gadgets', 'acme/widgets']);
  assert.deepEqual(find('', 'published'), ['acme/widgets', 'swe-bench/swe-bench-verified', 'acme/gadgets']);
});
