import assert from 'node:assert/strict';
import test from 'node:test';
import type { DatasetSummary } from './dataset.ts';
import type { DatasetSource } from './datasetSource.ts';
import type { JobSummary } from './jobSummary.ts';
import type { RunState } from './runState.ts';
import { defaultRunTarget } from './defaultRunTarget.ts';
import { groupByDataset } from './groupByDataset.ts';

const NO_SOURCE: DatasetSource = { name: null, version: null, path: null };

function dataset(path: string, patch: Partial<DatasetSummary> = {}): DatasetSummary {
  return { path, name: path.split('/').pop() ?? path, kind: 'dataset', description: '', taskCount: 1, manifestPath: null, runPath: path, ...patch };
}

function job(jobsDir: string, startedAt: string, source: Partial<DatasetSource> = {}, patch: Partial<JobSummary> = {}): JobSummary {
  return {
    path: `${jobsDir}/${startedAt}`,
    name: startedAt,
    folder: jobsDir.split('/').at(-2),
    jobsDir,
    startedAt,
    status: 'finished',
    source: { ...NO_SOURCE, ...source },
    ...patch,
  } as JobSummary;
}

function run(jobsDir: string | null, patch: Partial<RunState> = {}): RunState {
  return { id: 'run', kind: 'run', status: 'running', startedAt: '2026-12-14T00:00:00Z', jobPath: null, jobsDir, source: null, ...patch } as RunState;
}

test('registry runs get a group without local files, whatever their version', () => {
  const groups = groupByDataset([], [
    job('/r/datasets/hef/jobs', '2026-12-02', { name: 'hef', version: '2.0' }),
    job('/elsewhere/jobs', '2026-12-01', { name: 'hef', version: '1.0' }),
  ], []);
  assert.deepEqual(groups.map((group) => [group.key, group.dataset, group.jobs.length]), [['hef', null, 2]]);
  assert.deepEqual(defaultRunTarget(groups[0]), { mode: 'dataset', dataset: 'hef@2.0', path: '' });
});

test('local runs join the dataset their path is in, even with a shared folder name', () => {
  const datasets = [dataset('/r/datasets/a'), dataset('/r/samples/a', { runPath: '/r/samples/a/tasks' })];
  const groups = groupByDataset(datasets, [job('/r/datasets/a/jobs', '2026-12-01', { path: '/r/samples/a/tasks/one' })], []);
  assert.deepEqual(groups.map((group) => [group.key, group.jobs.length]), [['/r/samples/a', 1], ['a', 0]]);
  assert.deepEqual(defaultRunTarget(groups[0]), { mode: 'path', dataset: '', path: '/r/samples/a/tasks' });
});

test('published datasets join their local copy by manifest name', () => {
  const groups = groupByDataset([dataset('/r/datasets/b', { name: 'org/b' })], [job('/r/datasets/org-b/jobs', '2026-12-01', { name: 'org/b' })], []);
  assert.deepEqual(groups.map((group) => [group.key, group.jobs.length]), [['b', 1]]);
});

test('runs without a source fall back to their jobs folder', () => {
  const groups = groupByDataset([dataset('/r/samples/c')], [job('/r/datasets/c/jobs', '2026-12-01')], []);
  assert.deepEqual(groups.map((group) => [group.key, group.jobs.length]), [['c', 1]]);
});

test('a started run shows its dataset before any job is saved', () => {
  const groups = groupByDataset([dataset('/r/samples/a')], [], [
    run('/r/datasets/new/jobs', { source: { ...NO_SOURCE, name: 'new' } }),
    run(null, { kind: 'cli' }),
  ]);
  assert.deepEqual(groups.map((group) => [group.key, group.running, group.runs.length]), [['new', true, 1], ['a', false, 0]]);
});

test('a resumed run joins the dataset of its job', () => {
  const saved = job('/elsewhere/jobs', '2026-12-01', { name: 'hef' });
  const groups = groupByDataset([], [saved], [run('/elsewhere/jobs', { kind: 'resume', jobPath: saved.path })]);
  assert.deepEqual(groups.map((group) => [group.key, group.running]), [['hef', true]]);
});

test("a job's own process decides whether it is running", () => {
  const saved = job('/r/jobs', '2026-12-01', { name: 'hef' });
  const statusWith = (status: JobSummary['status'], runStatus: RunState['status']) => {
    const [group] = groupByDataset([], [{ ...saved, status }], [run('/r/jobs', { jobPath: saved.path, status: runStatus })]);
    return [group.jobs[0].status, group.running];
  };
  assert.deepEqual(statusWith('incomplete', 'running'), ['running', true]);
  assert.deepEqual(statusWith('running', 'stopped'), ['incomplete', false]);
  assert.deepEqual(statusWith('finished', 'exited'), ['finished', false]);
});

test('a new run drops content digests and is empty without a dataset', () => {
  const [group] = groupByDataset([], [job('/r/jobs', '2026-12-01', { name: 'org/d', version: 'sha256:abc' })], []);
  assert.equal(defaultRunTarget(group).dataset, 'org/d');
  assert.deepEqual(defaultRunTarget(null), { mode: 'dataset', dataset: '', path: '' });
});
