import assert from 'node:assert/strict';
import test from 'node:test';
import { lossAt } from './lossAt.ts';
import { niceTicks } from './niceTicks.ts';

test('niceTicks covers the largest value with round steps', () => {
  assert.deepEqual(niceTicks(2.674, 4), [0, 1, 2, 3]);
  assert.deepEqual(niceTicks(0.31, 4), [0, 0.1, 0.2, 0.3, 0.4]);
  assert.deepEqual(niceTicks(4000, 4), [0, 1000, 2000, 3000, 4000]);
  assert.deepEqual(niceTicks(0, 4), [0, 1]);
});

test('lossAt uses the last value measured by that step', () => {
  const points = [{ step: 1, loss: 3 }, { step: 10, loss: 2 }];
  assert.equal(lossAt(points, 0), null);
  assert.equal(lossAt(points, 9), 3);
  assert.equal(lossAt(points, 10), 2);
});
