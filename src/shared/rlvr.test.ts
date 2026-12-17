import assert from 'node:assert/strict';
import test from 'node:test';
import { rlvrConfig, rlvrEvalEvery, rlvrProblem, rlvrTaskSplit, RLVR_PORT } from './rlvr.ts';

test('holds back the same share of tasks as supervised training', () => {
  const names = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];
  const split = rlvrTaskSplit(names);
  assert.equal(split?.heldBack.length, 1);
  assert.equal(split?.train.length, 9);
  assert.equal(rlvrTaskSplit(['only']), null);
});

test('checks a run about ten times and always at least once', () => {
  assert.equal(rlvrEvalEvery(20), 2);
  assert.equal(rlvrEvalEvery(3), 1);
});

test('rejects attempts that cannot form a group', () => {
  const options = { runPath: '/data', attempts: 1, steps: 20, maxTurns: 8, maxTokens: 4096, startFrom: null };
  assert.match(rlvrProblem(options) ?? '', /Attempts/);
  assert.equal(rlvrProblem({ ...options, attempts: 4 }), null);
});

test('points the worker at the dataset, the held-back tasks and the model port', () => {
  const config = rlvrConfig('Qwen/Qwen3-4B', {
    runPath: '/data', attempts: 4, steps: 20, maxTurns: 8, maxTokens: 4096, startFrom: null,
  }, { train: ['a'], heldBack: ['b'] }, { datasetPath: 'dataset', adapter: null });
  assert.equal(config.datasetPath, 'dataset');
  assert.deepEqual(config.heldTasks, ['b']);
  assert.equal(config.port, RLVR_PORT);
  assert.equal(config.evalEvery, 2);
});
