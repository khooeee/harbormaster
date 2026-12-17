import assert from 'node:assert/strict';
import test from 'node:test';
import { sshArgs } from './sshArgs.ts';

const job = { host: 'me@gpu-1.local', key: 'a'.repeat(32) };

test('rejects SSH options, shell syntax and paths outside the training root', () => {
  for (const host of ['-oProxyCommand=x', 'gpu\n', 'gpu -p 42', 'user@-bad', 'gpu;id', '', '$(id)']) {
    assert.throws(() => sshArgs('', { ...job, host }, 'start'));
  }
  assert.throws(() => sshArgs('', { ...job, key: '../test' }, 'delete'));
  assert.throws(() => sshArgs('', job, 'status', -1));
});

test('noninteractive SSH verifies host keys and only forwards the loopback port for tests', () => {
  const status = sshArgs('print("ok")', job, 'status', 1024);
  assert.ok(status.includes('BatchMode=yes'));
  assert.ok(status.includes('StrictHostKeyChecking=yes'));
  assert.ok(status.includes('ForwardAgent=no'));
  assert.ok(!status.includes('-L'));
  assert.match(status.at(-1)!, / status a{32} 1024$/);
  const serve = sshArgs('', job, 'serve', 15000);
  assert.equal(serve[serve.indexOf('-L') + 1], '127.0.0.1:15000:127.0.0.1:15000');
});
