import assert from 'node:assert/strict';
import test from 'node:test';
import type { DatasetGroup } from './datasetGroup.ts';
import type { JobSummary } from './jobSummary.ts';
import { testResults } from './testResults.ts';

const job = (path: string, model: string, patch: Partial<JobSummary> = {}) =>
  ({ path, model, status: 'finished', startedAt: '2026-12-20T10:00:00', graded: 20, passed: 9, ...patch }) as JobSummary;
const group = (name: string, jobs: JobSummary[]): DatasetGroup => ({ key: name, name, dataset: null, jobs, runs: [], running: false });
const training = { id: 'my-model', baseModel: 'mlx-community/Qwen3-4B-4bit', createdAt: '2026-12-16T10:00:00Z' };

test('pairs the latest finished run of each model per dataset', () => {
  const results = testResults(training, [
    group('a', [
      job('/a/running', 'openai/my-model', { status: 'running' }),
      job('/a/new', 'openai/my-model'),
      job('/a/old', 'openai/my-model'),
      job('/a/base', 'openai/Qwen3-4B-4bit'),
    ]),
    group('b', [job('/b/other', 'openai/qwen4-35b')]),
    group('c', [job('/c/new', 'openai/my-model')]),
    group('d', [job('/d/before', 'openai/my-model', { startedAt: '2026-12-01T10:00:00' })]),
  ]);
  assert.deepEqual(results.map((result) => [result.dataset, result.original?.path ?? null, result.trained?.path ?? null]), [
    ['a', '/a/base', '/a/new'],
    ['c', null, '/c/new'],
  ]);
});
