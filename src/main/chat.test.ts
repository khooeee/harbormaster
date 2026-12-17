import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';
import type { ChatState, ChatTarget } from '../shared/chat';
import { SERVED_MODEL_API_BASE, type ServedModel } from '../shared/servedModel.ts';
import { ChatRunner } from './chat/ChatRunner.ts';
import { ChatStore } from './chat/ChatStore.ts';

const delta = (content: string) => `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`;
const done = 'data: [DONE]\n\n';

async function setup(t: TestContext) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'skipper-chat-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const dir = (id: string) => path.join(root, id);
  const target: ChatTarget = { id: randomUUID(), trainingId: 'example', variant: 'original' };
  await mkdir(dir(target.trainingId));
  const served: ServedModel = { ...target, model: 'openai/example', status: 'ready' };
  const store = new ChatStore(dir);
  const changes: ChatState[] = [];
  const chunks: string[] = [];
  const runner = new ChatRunner({
    store,
    served: () => served,
    onChanged: (state) => changes.push(structuredClone(state)),
    onChunk: ({ text }) => chunks.push(text),
  });
  return { target, served, runner, store, dir, changes, chunks };
}

test('streams text across split UTF-8 characters, saves it, then continues after restart with the original model', async (t) => {
  const { target, store, dir, runner, changes, chunks, served } = await setup(t);
  const first = 'What\n   is my name?';
  assert.equal(await runner.get(target), null);
  assert.deepEqual(await store.list(target.trainingId), []);
  const requests: unknown[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    assert.equal(url, `${SERVED_MODEL_API_BASE}/chat/completions`);
    requests.push(JSON.parse(String(init.body)));
    if (requests.length > 1) return new Response(delta('Yes.') + done);
    assert.deepEqual((await store.get(target))?.messages, [{ role: 'user', content: first }]);
    const bytes = new TextEncoder().encode(
      ': keepalive 1/2\n\ndata: {"choices":[{"delta":{"reasoning":"thinking"}}]}\n\n'
      + delta('Hi ') + delta('李!') + done,
    );
    return new Response(new ReadableStream({
      start(controller) {
        for (const byte of bytes) controller.enqueue(Uint8Array.of(byte));
        controller.close();
      },
    }));
  });
  await runner.send(target, first);
  assert.deepEqual(chunks, ['Hi ', '李!']);
  assert.deepEqual(changes.map((state) => state.reply), ['', null]);
  const reopened = new ChatStore(dir);
  const [chat] = await reopened.list(target.trainingId);
  assert.equal(chat.title, 'What is my name?');
  assert.equal(chat.variant, 'original');
  await reopened.rename(chat, ' My name ');
  const resumed = new ChatRunner({ store: reopened, served: () => served, onChanged: () => {}, onChunk: () => {} });
  const previous = [{ role: 'user', content: first }, { role: 'assistant', content: 'Hi 李!' }];
  assert.deepEqual((await resumed.get(chat))?.chat.messages, previous);
  await resumed.send(chat, 'Remember me?');
  assert.deepEqual(requests[1], {
    model: 'default_model',
    stream: true,
    messages: [...previous, { role: 'user', content: 'Remember me?' }],
  });
  assert.equal((await reopened.get(chat))?.title, 'My name');
  assert.equal((await reopened.get(chat))?.messages.length, 4);
});

test('only sends to the selected training and variant, and rejects unsafe chat paths', async (t) => {
  const { runner, served, target, store } = await setup(t);
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(delta('OK') + done));
  served.variant = 'trained';
  await assert.rejects(runner.send(target, 'Wrong model'), /Start the model/);
  served.variant = target.variant;
  served.trainingId = 'elsewhere';
  await assert.rejects(runner.send(target, 'Wrong training'), /Start the model/);
  served.trainingId = target.trainingId;
  await assert.rejects(runner.send({ ...target, id: '../training' }, 'Unsafe'), /Invalid chat id/);
  await assert.rejects(runner.send(target, '  '), /Enter a message/);
  assert.equal(fetch.mock.callCount(), 0);
  await runner.send(target, 'First');
  served.variant = 'trained';
  await assert.rejects(runner.send({ ...target, variant: 'trained' }, 'Switch'), /different model/);
  assert.equal(fetch.mock.callCount(), 1);
  assert.equal((await store.get(target))?.variant, 'original');
});

test('lists the most recently active chats first, skips broken files and deletes only the selected chat', async (t) => {
  const { target, store, dir } = await setup(t);
  const first = { ...target, title: 'A', updatedAt: '2026-01-01', messages: [{ role: 'user', content: 'A' }] };
  const second = { ...first, id: randomUUID(), title: 'B', updatedAt: '2026-01-02' };
  await store.save(first);
  await store.save(second);
  await writeFile(path.join(dir(target.trainingId), 'chats', `${randomUUID()}.json`), 'bad');
  assert.deepEqual((await store.list(target.trainingId)).map((chat) => chat.title), ['B', 'A']);
  await store.save({ ...first, updatedAt: '2026-01-03' });
  assert.deepEqual((await store.list(target.trainingId)).map((chat) => chat.title), ['A', 'B']);
  await store.remove(first);
  assert.equal(await store.get(first), null);
  assert.deepEqual(await store.get(second), second);
});

test('reopening during generation shows the partial reply, and Stop saves it and frees the model', async (t) => {
  const { runner, target, store } = await setup(t);
  const started = Promise.withResolvers<void>();
  t.mock.method(globalThis, 'fetch', async (_url: string, init: RequestInit) => new Response(new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(delta('So far')));
      init.signal!.addEventListener('abort', () => controller.error(init.signal!.reason));
      setImmediate(() => started.resolve());
    },
  })));
  const sending = runner.send(target, 'Tell me a story');
  await started.promise;
  assert.equal((await runner.get(target))?.reply, 'So far');
  assert.throws(() => runner.assertIdle(), /generating/);
  await assert.rejects(runner.send(target, 'Again'), /generating/);
  runner.stop(target.id);
  await sending;
  runner.assertIdle();
  assert.equal((await runner.get(target))?.reply, null);
  assert.deepEqual((await store.get(target))?.messages.at(-1), { role: 'assistant', content: 'So far' });
});

test('a failed or interrupted request can be retried without adding a second copy of the question', async (t) => {
  const { runner, target, store } = await setup(t);
  const replies = [
    new Response('{"error":"Model unavailable"}', { status: 500 }),
    new Response(': keepalive\n\n'),
    new Response(delta('Back') + done),
  ];
  t.mock.method(globalThis, 'fetch', async () => replies.shift());
  await assert.rejects(runner.send(target, 'Hello?'), /Model unavailable/);
  await assert.rejects(runner.send(target, null), /stopped before finishing/);
  await runner.send(target, null);
  assert.deepEqual((await store.get(target))?.messages, [
    { role: 'user', content: 'Hello?' },
    { role: 'assistant', content: 'Back' },
  ]);
  await assert.rejects(runner.send(target, null), /no message to retry/);
});

test('stopping before the first word allows a follow-up without changing the saved messages', async (t) => {
  const { runner, target, store } = await setup(t);
  const requests: unknown[] = [];
  t.mock.method(globalThis, 'fetch', async (_url: string, init: RequestInit) => {
    requests.push(JSON.parse(String(init.body)).messages);
    if (requests.length === 1) {
      runner.stop(target.id);
      init.signal!.throwIfAborted();
    }
    return new Response(delta('OK') + done);
  });
  await runner.send(target, 'Tell me a story.');
  await runner.send(target, 'Make it short.');
  assert.deepEqual(requests[1], [{ role: 'user', content: 'Tell me a story.\n\nMake it short.' }]);
  assert.deepEqual((await store.get(target))?.messages, [
    { role: 'user', content: 'Tell me a story.' },
    { role: 'user', content: 'Make it short.' },
    { role: 'assistant', content: 'OK' },
  ]);
});
