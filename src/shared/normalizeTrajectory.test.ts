import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeTrajectory } from './normalizeTrajectory.ts';

test('normalizes ATIF trajectory steps', () => {
  const steps = normalizeTrajectory({
    steps: [
      { step_id: 1, timestamp: '2026-01-01T00:00:00Z', source: 'user', message: 'Solve it' },
      {
        step_id: 2,
        timestamp: '2026-01-01T00:00:01Z',
        source: 'agent',
        message: 'Running ls',
        reasoning_content: 'Need to inspect files',
        tool_calls: [{ function_name: 'bash_command', arguments: { keystrokes: 'ls -la\n', duration: 0.2 } }],
        observation: { results: [{ content: 'total 0' }] },
        metrics: { prompt_tokens: 10, completion_tokens: 5, cached_tokens: 2 },
      },
    ],
  });

  assert.equal(steps.length, 2);
  assert.equal(steps[1].commands[0].keystrokes, 'ls -la\n');
  assert.equal(steps[1].commands[0].duration, 0.2);
  assert.deepEqual(steps[1].observations, ['total 0']);
  assert.equal(steps[1].metrics?.promptTokens, 10);
});

test('returns empty list for invalid trajectory', () => {
  assert.deepEqual(normalizeTrajectory(null), []);
  assert.deepEqual(normalizeTrajectory({ steps: 'nope' }), []);
});
