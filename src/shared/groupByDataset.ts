import type { DatasetSummary } from './dataset';
import type { DatasetGroup } from './datasetGroup';
import type { JobSummary } from './jobSummary';
import type { RunState } from './runState';
import { datasetKey } from './datasetKey.ts';
import { jobsFolder } from './jobsFolder.ts';
import { liveJobStatus } from './liveJobStatus.ts';
import { localDatasetKey } from './localDatasetKey.ts';

function latestActivity(group: DatasetGroup): number {
  const times = [...group.jobs, ...group.runs].map((item) => Date.parse(item.startedAt ?? ''));
  return Math.max(0, ...times.filter(Number.isFinite));
}

/** Datasets with local files or runs, most recently run first. */
export function groupByDataset(datasets: DatasetSummary[], jobs: JobSummary[], runs: RunState[]): DatasetGroup[] {
  const groups = new Map<string, DatasetGroup>();
  const groupFor = (key: string, name: string): DatasetGroup => {
    const group = groups.get(key) ?? { key, name, dataset: null, jobs: [], runs: [], running: false };
    groups.set(key, group);
    return group;
  };

  for (const dataset of datasets) {
    groupFor(localDatasetKey(dataset, datasets), dataset.name).dataset = dataset;
  }
  for (const job of jobs) {
    const group = groupFor(datasetKey(job.source, job.jobsDir, datasets), job.source.name ?? job.folder);
    const status = liveJobStatus(job, runs);
    group.jobs.push({ ...job, status });
    if (status === 'running') group.running = true;
  }
  for (const run of runs) {
    if (run.kind === 'cli' || !run.jobsDir) continue;
    const source = run.source ?? jobs.find((job) => job.path === run.jobPath)?.source ?? null;
    const group = groupFor(datasetKey(source, run.jobsDir, datasets), source?.name ?? jobsFolder(run.jobsDir));
    group.runs.push(run);
    if (run.status === 'running') group.running = true;
  }

  return [...groups.values()].sort((a, b) => latestActivity(b) - latestActivity(a) || a.name.localeCompare(b.name));
}
