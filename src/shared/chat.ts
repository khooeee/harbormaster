import type { ChatMessage } from './chatMessage';
import type { ModelVariant } from './servedModel';

/** A new chat has an id for Back and Forward, but no file until the first message. */
export interface ChatTarget {
  trainingId: string;
  id: string;
  variant: ModelVariant;
}

export interface ChatSummary extends ChatTarget {
  title: string;
  updatedAt: string;
}

export interface SavedChat extends ChatSummary {
  messages: ChatMessage[];
}

/** The reply in progress is kept separate until generation ends. */
export interface ChatState {
  chat: SavedChat;
  reply: string | null;
}
