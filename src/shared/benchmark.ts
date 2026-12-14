export type BenchmarkKind = 'dataset' | 'task' | 'group';

export interface BenchmarkSummary {
  path: string;
  name: string;
  kind: BenchmarkKind;
  description: string;
  taskCount: number;
}

export interface BenchmarkTaskEntry {
  name: string;
  digest: string | null;
  path: string | null;
}

export interface BenchmarkDetail extends BenchmarkSummary {
  tasks: BenchmarkTaskEntry[];
  manifestPath: string | null;
}

export interface CliResult {
  ok: boolean;
  exitCode: number | null;
  stdout: string;
  stderr: string;
}

export interface InitBenchmarkRequest {
  kind: 'dataset' | 'task';
  name: string;
  description: string;
  location: string;
  withMetric: boolean;
  steps: number | null;
  noPytest: boolean;
  noSolution: boolean;
}

export interface PublishBenchmarkRequest {
  paths: string[];
  tags: string[];
  visibility: 'private' | 'public';
}
