import type { RunRequest } from './runRequest';

/** Model settings to start the New run form with. */
export type RunPreset = Pick<RunRequest, 'agent' | 'model' | 'apiBase' | 'modelInfo'>;
