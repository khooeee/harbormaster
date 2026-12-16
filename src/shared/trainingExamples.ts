import type { ChatMessage } from './chatMessage';

/** One reply as the readable log has it, which holds the thinking that the exact conversation leaves out. */
export interface LoggedReply {
  reasoning: string | null;
  /** Length of the conversation up to and including this reply, as the model counted it. */
  tokens: number | null;
}

export interface TrainingExample {
  /** Ends with the reply to learn. */
  messages: ChatMessage[];
  tokens: number;
}

// How Terminus 2 starts its answer to a reply it could not use.
const CUT_OFF = 'ERROR!! NONE of the actions';
const UNREADABLE = 'Previous response had parsing errors';
const CHARS_PER_TOKEN = 3;

function withThinking(content: string, reasoning: string | null): string {
  if (content.includes('</think>')) return content.includes('<think>') ? content : `<think>\n${content}`;
  return reasoning?.trim() ? `<think>\n${reasoning.trim()}\n</think>\n\n${content}` : content;
}

/**
 * One example per reply Terminus 2 accepted, each with the conversation before it. Null when the
 * conversation and the log disagree on the replies, so thinking cannot be matched to them.
 */
export function trainingExamples(messages: ChatMessage[], logged: LoggedReply[]): TrainingExample[] | null {
  const answeredWith = (index: number, start: string) => messages[index + 1]?.content.startsWith(start) ?? false;
  // The log has no entry for replies that were cut off.
  const replies = messages.flatMap((message, index) => (message.role === 'assistant' && !answeredWith(index, CUT_OFF) ? [index] : []));
  if (replies.length === 0 || replies.length !== logged.length) return null;

  return replies.flatMap((index, position) => {
    if (answeredWith(index, UNREADABLE)) return [];
    const { reasoning, tokens } = logged[position];
    const example = [...messages.slice(0, index), { role: 'assistant', content: withThinking(messages[index].content, reasoning) }];
    const length = example.reduce((sum, message) => sum + message.content.length, 0);
    return [{ messages: example, tokens: tokens ?? Math.ceil(length / CHARS_PER_TOKEN) }];
  });
}
