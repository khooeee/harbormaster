/// <reference types="vite/client" />

import type { HarborApi } from './shared/harborApi';

declare global {
  interface Window {
    harbor: HarborApi;
  }

  const MAIN_WINDOW_VITE_DEV_SERVER_URL: string | undefined;
  const MAIN_WINDOW_VITE_NAME: string;
}

export {};
