import assert from 'node:assert/strict';
import test from 'node:test';
import { parseTrainingLog } from './parseTrainingLog.ts';

// Copied from mlx-lm 0.32.2, with its colors.
const LOG = [
  'Loading pretrained model',
  '\rFetching 10 files:   0%|          | 0/10\rFetching 10 files: 100%|██████████| 10/10',
  '\u001b[34m│\u001b[0m    \u001b[39mbatch · iters\u001b[0m   \u001b[1m1 · 12\u001b[0m   \u001b[34m│\u001b[0m',
  '  \u001b[38;5;244m   1\u001b[0m    \u001b[1;35mval\u001b[0m \u001b[1m2.674\u001b[0m    \u001b[38;5;244m4.33s\u001b[0m',
  '  \u001b[38;5;244m   2\u001b[0m    \u001b[1;32m3.141 ▼\u001b[0m    \u001b[1m   37\u001b[0m    \u001b[38;5;244m  0.3k\u001b[0m',
  '  \u001b[1;32msave\u001b[0m  \u001b[38;5;244m0000005_adapters.safetensors\u001b[0m',
  '  \u001b[38;5;244m   8\u001b[0m    \u001b[1;33m2.924 ▲\u001b[0m    \u001b[1m   44\u001b[0m    \u001b[38;5;244m  0.9k\u001b[0m',
].join('\n');

test('reads both losses from the trainer output', () => {
  const { train, heldBack } = parseTrainingLog(LOG);
  assert.deepEqual(heldBack, [{ step: 1, loss: 2.674 }]);
  assert.deepEqual(train, [{ step: 2, loss: 3.141 }, { step: 8, loss: 2.924 }]);
});

test('reads RLVR reward and held-back pass rate', () => {
  const { rewards, heldPass, train } = parseTrainingLog('Skipper 2 reward 0.250000 pass 0.250000\nSkipper 2 held 0.500000\n');
  assert.deepEqual(rewards, [{ step: 2, reward: 0.25, pass: 0.25 }]);
  assert.deepEqual(heldPass, [{ step: 2, pass: 0.5 }]);
  assert.deepEqual(train, []);
});

test('drops colors and earlier progress bar states from the log', () => {
  const { text } = parseTrainingLog(LOG);
  assert.ok(!text.includes('\u001b'));
  assert.ok(!text.includes('0%|          |'));
  assert.ok(text.includes('100%|██████████| 10/10'));
});
