import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { readTaskDetail } from './tasks/readTaskDetail.ts';
import { readTaskFile } from './tasks/readTaskFile.ts';

async function makeTask(t: test.TestContext): Promise<string> {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'skipper-task-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await mkdir(path.join(dir, 'tests'));
  await mkdir(path.join(dir, '.git'));
  await writeFile(path.join(dir, 'task.toml'), '[task]\nname = "acme/hello"\n\n[metadata]\ndifficulty = "easy"\n');
  await writeFile(path.join(dir, 'instruction.md'), 'Say hello.\n');
  await writeFile(path.join(dir, 'tests', 'test.sh'), 'echo ok\n');
  await writeFile(path.join(dir, 'tests', 'data.bin'), Buffer.from([1, 0, 2]));
  await writeFile(path.join(dir, '.git', 'HEAD'), 'ref\n');
  return dir;
}

test('readTaskDetail reads the instruction, settings, and visible files', async (t) => {
  const dir = await makeTask(t);
  const detail = await readTaskDetail(dir);
  assert.equal(detail?.name, 'acme/hello');
  assert.equal(detail?.instruction, 'Say hello.\n');
  assert.deepEqual(detail?.config.map((section) => section.name), ['task', 'metadata']);
  assert.deepEqual(detail?.files.map((file) => file.path), ['instruction.md', 'task.toml', 'tests/data.bin', 'tests/test.sh']);
});

test('readTaskDetail is null for a folder without task.toml', async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'skipper-task-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  assert.equal(await readTaskDetail(dir), null);
});

test('readTaskFile returns text, flags binary files, and refuses paths outside the task', async (t) => {
  const dir = await makeTask(t);
  assert.deepEqual(await readTaskFile(dir, 'tests/test.sh'), { text: 'echo ok\n' });
  assert.deepEqual(await readTaskFile(dir, 'tests/data.bin'), { reason: 'Binary file.' });
  await assert.rejects(readTaskFile(dir, '../outside.txt'), /outside the task folder/);
});
