export interface RunRequest {
  mode: 'dataset' | 'path';
  dataset: string;
  path: string;
  taskLimit: number | null;
  concurrency: number;
  agent: string;
  model: string;
  apiBase: string;
  apiKey: string;
  modelInfo: string;
  dockerPlatform: boolean;
  jobsDir: string;
}
