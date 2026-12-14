import assert from 'node:assert/strict';
import test from 'node:test';
import {
  harborAddArgs,
  harborCheckArgs,
  harborInitArgs,
  harborPublishArgs,
  harborRemoveArgs,
  harborSyncArgs,
} from './benchmarkArgs.ts';
import type { InitBenchmarkRequest } from './benchmark.ts';

const base: InitBenchmarkRequest = {
  kind: 'dataset',
  name: 'acme/widgets',
  description: 'Widget tasks',
  location: '/tmp/benchmarks/widgets',
  withMetric: true,
  steps: null,
  noPytest: false,
  noSolution: false,
};

test('builds dataset init args', () => {
  const args = harborInitArgs(base);
  assert.deepEqual(args.slice(0, 3), ['init', 'acme/widgets', '--dataset']);
  assert.ok(args.includes('--with-metric'));
  assert.ok(args.includes('--description') && args.includes('Widget tasks'));
  assert.ok(args.includes('--output-dir') && args.includes('/tmp/benchmarks/widgets'));
  assert.ok(!args.includes('--steps'));
});

test('builds task init args', () => {
  const args = harborInitArgs({ ...base, kind: 'task', steps: 3, noPytest: true, withMetric: false });
  assert.ok(args.includes('--task'));
  assert.ok(args.includes('--steps') && args.includes('3'));
  assert.ok(args.includes('--no-pytest'));
  assert.ok(!args.includes('--with-metric'));
});

test('builds add/remove/sync args', () => {
  assert.deepEqual(harborAddArgs('/ds', ['/a', '/b']), ['add', '/a', '/b', '--to', '/ds']);
  assert.deepEqual(harborRemoveArgs('/ds', 'acme/first'), ['remove', 'acme/first', '--from', '/ds']);
  assert.deepEqual(harborSyncArgs('/ds', true), ['sync', '/ds', '--upgrade']);
  assert.deepEqual(harborSyncArgs('/ds', false), ['sync', '/ds']);
});

test('builds check and publish args', () => {
  assert.deepEqual(harborCheckArgs('/task'), ['task', 'check', '/task']);
  const publish = harborPublishArgs({ paths: ['/ds'], tags: ['v1', ' '], visibility: 'public' });
  assert.deepEqual(publish, ['publish', '/ds', '--tag', 'v1', '--public']);
  const priv = harborPublishArgs({ paths: ['/ds'], tags: [], visibility: 'private' });
  assert.deepEqual(priv, ['publish', '/ds', '--private']);
});
