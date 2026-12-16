import assert from 'node:assert/strict';
import test from 'node:test';
import { trainerArgs } from './trainerArgs.ts';
import { trainingSteps } from './trainingSteps.ts';

test('turns examples and passes into whole updates', () => {
  assert.equal(trainingSteps(2000, 2), 4000);
  assert.equal(trainingSteps(5, 1), 8);
  assert.equal(trainingSteps(1, 1), 4);
});

test('trains on the last reply and leaves room above the length limit', () => {
  const args = trainerArgs({ baseModel: 'org/model', dataDir: '/d', adapterDir: '/a', steps: 4000, maxTokens: 8192 });
  const value = (flag: string) => args[args.indexOf(flag) + 1];
  assert.ok(args.includes('--mask-prompt'));
  assert.equal(value('--iters'), '4000');
  assert.equal(value('--steps-per-report'), '40');
  assert.equal(value('--save-every'), '400');
  assert.equal(value('--max-seq-length'), '10240');
});
