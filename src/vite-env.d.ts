/// <reference types="vite/client" />

import type { HarborApi } from './shared/harborApi';
import type { TrainingApi } from './shared/trainingApi';

declare global {
  interface Window {
    harbor: HarborApi;
    training: TrainingApi;
  }

  const MAIN_WINDOW_VITE_DEV_SERVER_URL: string | undefined;
  const MAIN_WINDOW_VITE_NAME: string;
}

export {};
