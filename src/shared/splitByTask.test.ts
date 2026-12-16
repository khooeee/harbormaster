import assert from 'node:assert/strict';
import test from 'node:test';
import { splitByTask } from './splitByTask.ts';

test('holds back whole tasks, about a tenth of them', () => {
  const items = Array.from({ length: 60 }, (_, index) => ({ task: `task-${index % 20}`, index }));
  const split = splitByTask(items);
  assert.ok(split);
  const held = new Set(split.heldBack.map((item) => item.task));
  assert.equal(held.size, 2);
  assert.equal(split.heldBack.length, 6);
  assert.ok(split.train.every((item) => !held.has(item.task)));
  assert.equal(split.train.length + split.heldBack.length, 60);
});

test('needs at least two tasks', () => {
  assert.equal(splitByTask([{ task: 'a' }, { task: 'a' }]), null);
  assert.equal(splitByTask([{ task: 'a' }, { task: 'b' }])?.heldBack.length, 1);
});
