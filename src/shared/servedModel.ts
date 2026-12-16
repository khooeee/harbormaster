export type ModelVariant = 'trained' | 'original';

/** A model Skipper is running so it can be tested. */
export interface ServedModel {
  trainingId: string;
  variant: ModelVariant;
  /** As entered in New run. */
  model: string;
  status: 'starting' | 'ready';
}

/** Fixed, so a saved test run can be resumed later. */
export const SERVED_MODEL_PORT = 9932;
export const SERVED_MODEL_API_BASE = `http://127.0.0.1:${SERVED_MODEL_PORT}/v1`;
export const SERVED_MODEL_MAX_OUTPUT = 8192;
