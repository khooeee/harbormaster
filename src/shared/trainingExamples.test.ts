import assert from 'node:assert/strict';
import test from 'node:test';
import type { ChatMessage } from './chatMessage.ts';
import { trainingExamples } from './trainingExamples.ts';

const user = (content: string): ChatMessage => ({ role: 'user', content });
const reply = (content: string): ChatMessage => ({ role: 'assistant', content });

test('makes one example per reply, with thinking only on the reply to learn', () => {
  const messages = [user('task'), reply('{"a":1}'), user('output'), reply('{"b":2}')];
  const examples = trainingExamples(messages, [{ reasoning: 'look', tokens: 100 }, { reasoning: 'done', tokens: 250 }]);
  assert.deepEqual(examples, [
    { messages: [user('task'), reply('<think>\nlook\n</think>\n\n{"a":1}')], tokens: 100 },
    { messages: [user('task'), reply('{"a":1}'), user('output'), reply('<think>\ndone\n</think>\n\n{"b":2}')], tokens: 250 },
  ]);
});

test('leaves out replies Terminus 2 rejected', () => {
  const messages = [
    user('task'),
    reply('way too long'),
    user('ERROR!! NONE of the actions you just requested were performed'),
    reply('not json'),
    user('Previous response had parsing errors:\nERROR: No valid JSON'),
    reply('{"ok":true}'),
  ];
  const examples = trainingExamples(messages, [{ reasoning: null, tokens: 10 }, { reasoning: null, tokens: 20 }]);
  assert.equal(examples?.length, 1);
  assert.equal(examples?.[0].messages.at(-1)?.content, '{"ok":true}');
  assert.equal(examples?.[0].tokens, 20);
});

test('refuses a conversation that does not match its log', () => {
  assert.equal(trainingExamples([user('task'), reply('x')], []), null);
  assert.equal(trainingExamples([user('task')], []), null);
});

test('keeps thinking that is already in the reply and estimates missing lengths', () => {
  const examples = trainingExamples([user('abc'), reply('plan</think>go')], [{ reasoning: 'other', tokens: null }]);
  assert.equal(examples?.[0].messages[1].content, '<think>\nplan</think>go');
  assert.equal(examples?.[0].tokens, Math.ceil((3 + 22) / 3));
});
