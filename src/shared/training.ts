import type { Device, RemoteJob } from './trainingTarget';
import type { LossPoint } from './lossPoint';
import type { HeldPassPoint, RewardPoint } from './rewardPoint';

export type TrainingMethod = 'sft' | 'rlvr';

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
  /** Missing on trainings from before RLVR. Those are supervised. */
  method?: TrainingMethod;
  /** Agent turns per attempt. RLVR only. */
  maxTurns?: number;
  /** A previous training whose adapter this run started from. */
  startFrom?: string | null;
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
  rewards: RewardPoint[];
  heldPass: HeldPassPoint[];
  log: string;
  /** Whether a trained model was saved. Stopped trainings can have one too. */
  hasModel: boolean;
  downloaded: boolean;
  connectionError?: string;
}
