import type { ChatMessage } from '../../shared/chatMessage';
import { SERVED_MODEL_API_BASE } from '../../shared/servedModel.ts';

/** Some chat templates require alternating roles, even if Stop left a question unanswered. */
function alternatingMessages(messages: ChatMessage[]): ChatMessage[] {
  const result: ChatMessage[] = [];
  for (const message of messages) {
    const previous = result.at(-1);
    if (message.role === 'user' && previous?.role === 'user') {
      previous.content += `\n\n${message.content}`;
    } else {
      result.push({ role: message.role, content: message.content });
    }
  }
  return result;
}

/** MLX sends one JSON object per data line. Network chunks can split a line or a character. */
export async function streamReply(
  messages: ChatMessage[],
  signal: AbortSignal,
  onText: (text: string) => void,
): Promise<void> {
  const response = await fetch(`${SERVED_MODEL_API_BASE}/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model: 'default_model', messages: alternatingMessages(messages), stream: true }),
    signal,
  });
  if (!response.ok || !response.body) {
    const body = await response.json().catch(() => null);
    const error = body?.error;
    throw new Error((typeof error === 'string' ? error : error?.message) || `The model returned HTTP ${response.status}.`);
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let pending = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) throw new Error('The model stopped before finishing its reply.');
      const lines = (pending + value).split('\n');
      pending = lines.pop()!;
      for (const line of lines) {
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim();
        if (data === '[DONE]') return;
        const event = JSON.parse(data);
        if (event.error) throw new Error(event.error.message ?? event.error);
        const text = event.choices?.[0]?.delta?.content;
        if (typeof text === 'string' && text) onText(text);
      }
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
}
