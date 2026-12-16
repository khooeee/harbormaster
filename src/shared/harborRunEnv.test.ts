import assert from 'node:assert/strict';
import test from 'node:test';
import { harborRunEnv } from './harborRunEnv.ts';
import type { RunRequest } from './runRequest.ts';

const request: RunRequest = {
  mode: 'dataset',
  dataset: 'humanevalfix@1.0',
  path: '',
  taskLimit: null,
  attempts: 1,
  concurrency: 1,
  agent: 'terminus-2',
  model: 'openai/qwen4-35b',
  apiBase: 'http://localhost:9931/v1',
  apiKey: '',
  modelInfo: '',
  dockerPlatform: true,
  jobsDir: '/tmp/jobs',
};

test('sets local model env', () => {
  const env = harborRunEnv(request, { PATH: '/bin' });
  assert.equal(env.OPENAI_API_KEY, 'dummy');
  assert.equal(env.DOCKER_DEFAULT_PLATFORM, 'linux/amd64');
  assert.equal(env.PATH, '/bin');
});

test('removes docker platform when disabled', () => {
  const env = harborRunEnv({ ...request, dockerPlatform: false, apiKey: 'real' }, { DOCKER_DEFAULT_PLATFORM: 'linux/amd64' });
  assert.equal(env.OPENAI_API_KEY, 'real');
  assert.equal(env.DOCKER_DEFAULT_PLATFORM, undefined);
});
