export type DatasetKind = 'dataset' | 'task';

export interface DatasetSummary {
  path: string;
  name: string;
  kind: DatasetKind;
  description: string;
  taskCount: number;
  /** Null for single tasks and for task folders without a dataset.toml. */
  manifestPath: string | null;
  /** Path `harbor run -p` accepts: the folder directly holding the tasks. Null without local tasks. */
  runPath: string | null;
}

export interface DatasetTaskEntry {
  name: string;
  digest: string | null;
  path: string | null;
}

export interface DatasetDetail extends DatasetSummary {
  tasks: DatasetTaskEntry[];
}

export interface CliResult {
  ok: boolean;
  exitCode: number | null;
  stdout: string;
  stderr: string;
}

export interface InitRequest {
  kind: DatasetKind;
  name: string;
  description: string;
  location: string;
  withMetric: boolean;
  steps: number | null;
  noPytest: boolean;
  noSolution: boolean;
}

export interface PublishRequest {
  paths: string[];
  tags: string[];
  visibility: 'private' | 'public';
}
