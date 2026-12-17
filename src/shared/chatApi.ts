import type { ChatState, ChatSummary, ChatTarget } from './chat';

export interface ChatApi {
  list(trainingId: string): Promise<ChatSummary[]>;
  get(target: ChatTarget): Promise<ChatState | null>;
  rename(target: ChatTarget, title: string): Promise<void>;
  remove(target: ChatTarget): Promise<boolean>;
  /** Null retries the last unanswered message. */
  send(target: ChatTarget, text: string | null): Promise<void>;
  stop(id: string): Promise<void>;
  onChanged(cb: (state: ChatState) => void): () => void;
  onChunk(cb: (chunk: { id: string; text: string }) => void): () => void;
}
