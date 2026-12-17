import type { Device, RemoteJob } from './trainingTarget';
import type { LossPoint } from './lossPoint';

export type TrainingStatus = 'running' | 'finished' | 'stopped' | 'error';

/** A dataset as the sidebar identifies it. */
export interface TrainingDataset {
  key: string;
  name: string;
}

/** Saved as `training.json` in the training's folder. */
export interface Training {
  /** Also its folder name. */
  id: string;
  baseModel: string;
  /** Older trainings used MLX-LM on this Mac. */
  device?: Device;
  remote?: RemoteJob;
  datasets: TrainingDataset[];
  attempts: number;
  examples: number;
  heldBackTasks: number;
  steps: number;
  status: TrainingStatus;
  createdAt: string;
  finishedAt: string | null;
  error: string | null;
}

export interface TrainingDetail extends Training {
  train: LossPoint[];
  heldBack: LossPoint[];
  log: string;
  /** Whether a trained model was saved. Stopped trainings can have one too. */
  hasModel: boolean;
  downloaded: boolean;
  connectionError?: string;
}
