import assert from 'node:assert/strict';
import test from 'node:test';
import { runFailureMessage } from './runFailureMessage.ts';

test('includes the exit code and last log line', () => {
  assert.equal(
    runFailureMessage('starting\nValueError: bad network policy\n', 1, null),
    'harbor exited with code 1: ValueError: bad network policy',
  );
});

test('skips blank lines and strips ANSI codes', () => {
  assert.equal(
    runFailureMessage('ok\n\n\x1b[31mboom\x1b[0m   \n', 2, null),
    'harbor exited with code 2: boom',
  );
});

test('truncates a long last line', () => {
  const message = runFailureMessage(`x\n${'y'.repeat(300)}`, 1, null);
  assert.ok(message.endsWith('…'));
  assert.ok(message.length < 230);
});

test('falls back to the reason when the log is empty', () => {
  assert.equal(runFailureMessage('', null, 'SIGTERM'), 'harbor exited with signal SIGTERM');
});
