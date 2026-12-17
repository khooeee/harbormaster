/// <reference types="vite/client" />

import type { ChatApi } from './shared/chatApi';
import type { HarborApi } from './shared/harborApi';
import type { TrainingApi } from './shared/trainingApi';

declare global {
  interface Window {
    chat: ChatApi;
    harbor: HarborApi;
    training: TrainingApi;
  }

  const MAIN_WINDOW_VITE_DEV_SERVER_URL: string | undefined;
  const MAIN_WINDOW_VITE_NAME: string;
}

export {};
