import assert from 'node:assert/strict';
import test from 'node:test';
import { harborJobName } from './harborJobName.ts';
import { harborRunArgs } from './harborRunArgs.ts';
import type { RunRequest } from './runRequest.ts';

const base: RunRequest = {
  mode: 'dataset',
  dataset: 'humanevalfix@1.0',
  path: '',
  taskLimit: 20,
  attempts: 1,
  concurrency: 2,
  agent: 'terminus-2',
  model: 'openai/qwen4-35b',
  apiBase: 'http://localhost:9931/v1',
  apiKey: 'dummy',
  modelInfo: '{"max_input_tokens":57344}',
  dockerPlatform: true,
  jobsDir: '/tmp/jobs',
};

test('builds dataset run args', () => {
  const args = harborRunArgs(base, '2026-12-07__22-19-07');
  assert.deepEqual(args.slice(0, 2), ['run', '-d']);
  assert.ok(args.includes('humanevalfix@1.0'));
  assert.ok(args.includes('-l') && args.includes('20'));
  assert.ok(args.includes('-n') && args.includes('2'));
  assert.ok(args.includes('api_base=http://localhost:9931/v1'));
  assert.ok(args.includes('model_info={"max_input_tokens":57344}'));
  assert.ok(args.includes('--jobs-dir') && args.includes('/tmp/jobs'));
  assert.equal(args[args.indexOf('--job-name') + 1], '2026-12-07__22-19-07');
  assert.ok(args.includes('--quiet'));
});

test('builds path run args and omits empty model_info', () => {
  const args = harborRunArgs({ ...base, mode: 'path', path: '/tmp/task', dataset: '', modelInfo: '  ', taskLimit: null }, 'job');
  assert.ok(args.includes('-p') && args.includes('/tmp/task'));
  assert.ok(!args.includes('-d'));
  assert.ok(!args.some((arg) => arg.startsWith('model_info=')));
  assert.ok(!args.includes('-l'));
});

test('asks for several attempts only when there are several', () => {
  assert.ok(!harborRunArgs(base, 'job').includes('-k'));
  const args = harborRunArgs({ ...base, attempts: 4 }, 'job');
  assert.equal(args[args.indexOf('-k') + 1], '4');
});

test('saves exact conversations only for the agent that can train a model', () => {
  assert.ok(harborRunArgs(base, 'job').includes('store_all_messages=true'));
  assert.ok(!harborRunArgs({ ...base, agent: 'codex' }, 'job').includes('store_all_messages=true'));
});

test('names jobs the way Harbor does', () => {
  assert.equal(harborJobName(new Date(2026, 0, 7, 2, 19, 7)), '2026-01-07__02-19-07');
});
