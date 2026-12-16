import type { TrainingDataset } from './training';

export interface TrainingRequest {
  name: string;
  baseModel: string;
  jobPaths: string[];
  datasets: TrainingDataset[];
  /** Times to go through all the examples. */
  passes: number;
  /** Examples longer than this are left out. */
  maxTokens: number;
}
