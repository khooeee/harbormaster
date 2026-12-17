import assert from 'node:assert/strict';
import test from 'node:test';
import { trainerArgs } from './trainerArgs.ts';
import { trainingSteps } from './trainingSteps.ts';
import { parseTrainingLog } from './parseTrainingLog.ts';
import { trainingModels } from './trainingTarget.ts';
import { serverArgs } from './serverArgs.ts';

test('counts Unsloth optimizer updates, rounding partial batches up once', () => {
  assert.equal(trainingSteps(2000, 2), 1000);
  assert.equal(trainingSteps(5, 1), 2);
  assert.equal(trainingSteps(1, 1), 1);
  assert.deepEqual(trainerArgs('org/model', 8192, 1000), ['org/model', '10240', '1000', '4']);
});

test('reports training and validation against the same update', () => {
  const log = '  Step 1/4 | Loss: 2.0043\n\nSkipper 1 train 2.004268\nSkipper 1 val 2.545484\n';
  const { train, heldBack } = parseTrainingLog(log);
  assert.deepEqual(train, [{ step: 1, loss: 2.004268 }]);
  assert.deepEqual(heldBack, [{ step: 1, loss: 2.545484 }]);
});

test('old trainings and new Mac adapters both use MLX-LM for testing', () => {
  const baseModel = trainingModels('mac')[0];
  const old = serverArgs({ baseModel }, 'trained', 4444, '');
  assert.equal(baseModel, 'mlx-community/Qwen3-4B-4bit');
  assert.ok(old.includes('mlx_lm.server'));
  assert.ok(old.includes('--adapter-path'));
  assert.deepEqual(old, serverArgs({ baseModel, device: 'mac' }, 'trained', 4444, ''));
  assert.ok(!serverArgs({ baseModel }, 'original', 4444, '').includes('--adapter-path'));
});

test('vLLM serves the requested variant as default_model on loopback', () => {
  const device = 'cuda';
  const baseModel = trainingModels(device)[0];
  assert.equal(baseModel, 'Qwen/Qwen3-4B');
  const trained = serverArgs({ device, baseModel }, 'trained', 4444, 'secret');
  const original = serverArgs({ device, baseModel }, 'original', 4444, 'secret');
  for (const args of [trained, original]) {
    assert.ok(args.includes('vllm'));
    assert.equal(args[args.indexOf('--host') + 1], '127.0.0.1');
    assert.equal(args[args.indexOf('--api-key') + 1], 'secret');
  }
  assert.ok(trained.includes('default_model=./adapters'));
  assert.ok(!original.includes('--enable-lora'));
  assert.equal(original[original.indexOf('--served-model-name') + 1], 'default_model');
});
