import assert from 'node:assert/strict';
import test from 'node:test';
import { parseShellEnv } from './parseShellEnv.ts';

test('reads the variables between the marks and ignores startup noise', () => {
  const env = parseShellEnv('welcome!\nMARKPATH=/opt/homebrew/bin:/bin\0URL=a=b\0MULTI=one\ntwo\0MARKbye', 'MARK');
  assert.deepEqual(env, { PATH: '/opt/homebrew/bin:/bin', URL: 'a=b', MULTI: 'one\ntwo' });
});

test('drops shell state and variables that change how Electron or Node run', () => {
  const env = parseShellEnv('MARKPWD=/tmp\0SHLVL=2\0NODE_OPTIONS=--inspect\0ELECTRON_RUN_AS_NODE=1\0HOME=/home/me\0MARK', 'MARK');
  assert.deepEqual(env, { HOME: '/home/me' });
});

test('returns undefined until both marks have arrived', () => {
  assert.equal(parseShellEnv('noise', 'MARK'), undefined);
  assert.equal(parseShellEnv('MARKPATH=/bin\0', 'MARK'), undefined);
});
