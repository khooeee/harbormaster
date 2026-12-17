import type { RlvrOptions } from './rlvr';
import type { TrainingDataset, TrainingMethod } from './training';

export interface TrainingRequest {
  method?: TrainingMethod;
  name: string;
  host?: string;
  baseModel: string;
  jobPaths: string[];
  datasets: TrainingDataset[];
  /** Times to go through all the examples. */
  passes: number;
  /** Examples longer than this are left out. Supervised only. */
  maxTokens: number;
  rlvr?: RlvrOptions;
}
