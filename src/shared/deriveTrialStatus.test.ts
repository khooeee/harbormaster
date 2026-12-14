import assert from 'node:assert/strict';
import test from 'node:test';
import { deriveTrialStatus } from './deriveTrialStatus.ts';

test('maps timeout and cancellation exceptions', () => {
  assert.equal(deriveTrialStatus({ exceptionType: 'AgentTimeoutError' }), 'timeout');
  assert.equal(deriveTrialStatus({ exceptionType: 'VerifierTimeoutError' }), 'timeout');
  assert.equal(deriveTrialStatus({ exceptionType: 'CancelledError' }), 'cancelled');
  assert.equal(deriveTrialStatus({ exceptionType: 'RuntimeError' }), 'error');
});

test('maps rewards and unfinished trials', () => {
  assert.equal(deriveTrialStatus({ reward: 1 }), 'passed');
  assert.equal(deriveTrialStatus({ reward: 0 }), 'failed');
  assert.equal(deriveTrialStatus({ finished: true }), 'error');
  assert.equal(deriveTrialStatus({}), 'running');
});
