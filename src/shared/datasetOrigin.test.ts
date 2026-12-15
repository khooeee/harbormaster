import assert from 'node:assert/strict';
import test from 'node:test';
import type { DatasetGroup } from './datasetGroup.ts';
import type { DatasetSource } from './datasetSource.ts';
import type { DatasetSummary } from './dataset.ts';
import type { JobSummary } from './jobSummary.ts';
import type { RunState } from './runState.ts';
import { datasetOrigin } from './datasetOrigin.ts';
import { datasetTooltip, shortDatasetVersion } from './datasetTooltip.ts';

const NO_SOURCE: DatasetSource = { name: null, version: null, path: null };

function dataset(path: string, patch: Partial<DatasetSummary> = {}): DatasetSummary {
  return { path, name: path.split('/').pop() ?? path, kind: 'dataset', description: '', taskCount: 2, manifestPath: null, runPath: path, ...patch };
}

function job(source: Partial<DatasetSource> = {}): JobSummary {
  return { source: { ...NO_SOURCE, ...source } } as JobSummary;
}

function run(source: DatasetSource | null): RunState {
  return { source } as RunState;
}

function group(patch: Partial<DatasetGroup> = {}): DatasetGroup {
  return { key: 'k', name: 'k', dataset: null, jobs: [], runs: [], running: false, ...patch };
}

test('a scanned local dataset is local', () => {
  const info = datasetOrigin(group({ dataset: dataset('/r/datasets/a') }));
  assert.equal(info.origin, 'local');
  assert.equal(info.source, null);
});

test('a group with only a registry name is registry', () => {
  const info = datasetOrigin(group({ name: 'org/bench', jobs: [job({ name: 'org/bench', version: '2.0' })] }));
  assert.equal(info.origin, 'registry');
  assert.equal(info.source?.version, '2.0');
});

test('a group with a local path but no scanned dataset is path', () => {
  const info = datasetOrigin(group({ name: 'tasks', jobs: [job({ path: '/elsewhere/tasks' })] }));
  assert.equal(info.origin, 'path');
});

test('a filesystem path recorded as name is still path', () => {
  for (const name of ['/elsewhere/tasks', '~/tasks', './tasks', 'C:\\tasks']) {
    assert.equal(datasetOrigin(group({ jobs: [job({ name })] })).origin, 'path', name);
  }
});

test('a live run source counts when there are no saved jobs', () => {
  const info = datasetOrigin(group({ runs: [run({ name: 'org/bench', version: '1.0', path: null })] }));
  assert.equal(info.origin, 'registry');
});

test('a group with no recorded source is unknown', () => {
  assert.equal(datasetOrigin(group()).origin, 'unknown');
  assert.equal(datasetOrigin(group({ jobs: [job()] })).origin, 'unknown');
});

test('tooltip describes each origin', () => {
  assert.equal(
    datasetTooltip(group({ name: 'a', dataset: dataset('/r/datasets/a') })),
    'a\nLocal dataset · 2 tasks\n/r/datasets/a',
  );
  assert.equal(
    datasetTooltip(group({ name: 'org/bench', jobs: [job({ name: 'org/bench', version: '2.0' })] })),
    'org/bench\nRegistry dataset · version 2.0',
  );
  assert.equal(
    datasetTooltip(group({ name: 'tasks', jobs: [job({ path: '/elsewhere/tasks' })] })),
    'tasks\nLocal dataset\nRun from /elsewhere/tasks',
  );
  assert.equal(datasetTooltip(group()), 'k\nSource unknown');
});

test('tooltip shortens long versions', () => {
  const digest = `sha256:${'a'.repeat(64)}`;
  const tip = datasetTooltip(group({ name: 'org/bench', jobs: [job({ name: 'org/bench', version: digest })] }));
  assert.equal(tip, `org/bench\nRegistry dataset · version ${shortDatasetVersion(digest)}`);
  assert.ok(!tip.includes('a'.repeat(20)));
});
