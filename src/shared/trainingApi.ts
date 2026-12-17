import type { ModelVariant, ServedModel } from './servedModel';
import type { Training, TrainingDetail } from './training';
import type { TrainingRequest } from './trainingRequest';
import type { LocalDevice } from './trainingTarget';
import type { TrainingRun } from './trainingRun';

export interface TrainingApi {
  list(): Promise<Training[]>;
  get(id: string): Promise<TrainingDetail | null>;
  localDevice(): Promise<LocalDevice>;
  checkHost(host: string): Promise<string>;
  download(id: string): Promise<void>;
  /** Whether the usual local model server is up, which may leave too little memory. */
  otherServerRunning(): Promise<boolean>;
  readRuns(jobPaths: string[], maxTokens: number): Promise<TrainingRun[]>;
  start(request: TrainingRequest): Promise<Training>;
  stop(id: string): Promise<void>;
  remove(id: string): Promise<boolean>;
  /** Resolves once the model answers. */
  serve(id: string, variant: ModelVariant): Promise<ServedModel>;
  served(): Promise<ServedModel | null>;
  stopServing(): Promise<void>;
  onChanged(cb: () => void): () => void;
}
