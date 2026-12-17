import type { ChatState, ChatTarget, SavedChat } from '../../shared/chat';
import type { ServedModel } from '../../shared/servedModel';
import type { ChatStore } from './ChatStore';
import { streamReply } from './streamReply.ts';

interface ActiveReply {
  target: ChatTarget;
  controller: AbortController;
  state: ChatState | null;
}

interface Options {
  store: ChatStore;
  served: () => ServedModel | null;
  onChanged: (state: ChatState) => void;
  onChunk: (chunk: { id: string; text: string }) => void;
}

/** Keep generation in the main process so leaving the page doesn't drop a reply. */
export class ChatRunner {
  private readonly options: Options;
  private active: ActiveReply | null = null;

  constructor(options: Options) {
    this.options = options;
  }

  async get(target: ChatTarget): Promise<ChatState | null> {
    const chat = await this.options.store.get(target);
    const state = this.active?.state;
    if (state?.chat.id === target.id && state.chat.trainingId === target.trainingId) return state;
    return chat && { chat, reply: null };
  }

  assertIdle(id?: string): void {
    if (this.active && (!id || this.active.target.id === id)) {
      throw new Error('A chat is still generating a reply. Stop it or wait for it to finish.');
    }
  }

  stop(id: string): void {
    if (this.active?.target.id === id) this.active.controller.abort();
  }

  async send(target: ChatTarget, text: string | null): Promise<void> {
    this.assertIdle();
    const active: ActiveReply = { target, controller: new AbortController(), state: null };
    this.active = active;
    try {
      const saved = await this.options.store.get(target);
      const served = this.options.served();
      if (served?.status !== 'ready' || served.trainingId !== target.trainingId || served.variant !== target.variant) {
        throw new Error('Start the model for this chat first.');
      }
      if (text === null && saved?.messages.at(-1)?.role !== 'user') throw new Error('There is no message to retry.');
      if (text !== null && !text.trim()) throw new Error('Enter a message.');
      const chat: SavedChat = {
        id: target.id,
        trainingId: target.trainingId,
        variant: target.variant,
        title: saved?.title ?? Array.from(text!.trim().replace(/\s+/g, ' ')).slice(0, 80).join(''),
        updatedAt: new Date().toISOString(),
        messages: saved?.messages ?? [],
      };
      if (text !== null) chat.messages.push({ role: 'user', content: text });
      await this.options.store.save(chat);
      const state: ChatState = { chat, reply: '' };
      active.state = state;
      this.options.onChanged(state);
      await this.generate(state, active.controller.signal);
    } finally {
      this.active = null;
      if (active.state) this.options.onChanged({ chat: active.state.chat, reply: null });
    }
  }

  private async generate(state: ChatState, signal: AbortSignal): Promise<void> {
    const { chat } = state;
    try {
      await streamReply(chat.messages, signal, (text) => {
        state.reply += text;
        this.options.onChunk({ id: chat.id, text });
      });
      if (!state.reply) throw new Error('The model returned an empty reply.');
    } catch (error) {
      if (!signal.aborted) throw error;
    } finally {
      // Keep whatever the user saw, even when they pressed Stop halfway through.
      if (state.reply) {
        const next = {
          ...chat,
          messages: [...chat.messages, { role: 'assistant', content: state.reply }],
          updatedAt: new Date().toISOString(),
        };
        await this.options.store.save(next);
        state.chat = next;
      }
    }
  }
}
