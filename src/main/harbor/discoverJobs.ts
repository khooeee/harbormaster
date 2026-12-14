import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import type { JobSummary } from '../../shared/jobSummary';
import { benchmarksRoot, introRoot } from '../paths';
import { summarizeJobDir } from './summarizeJob';

async function isDir(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
}

async function exists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

export async function normalizeJobsDir(input: string): Promise<string | null> {
  if (!(await isDir(input))) return null;
  if (await exists(path.join(input, 'config.json'))) return path.dirname(input);
  const nested = path.join(input, 'jobs');
  if (await isDir(nested)) return nested;
  return input;
}

async function benchmarkJobsDirs(root: string): Promise<string[]> {
  try {
    const entries = await readdir(root, { withFileTypes: true });
    const dirs = await Promise.all(entries.filter((entry) => entry.isDirectory()).map(async (entry) => {
      const jobsDir = path.join(root, entry.name, 'jobs');
      return (await isDir(jobsDir)) ? jobsDir : null;
    }));
    return dirs.filter((dir): dir is string => Boolean(dir));
  } catch {
    return [];
  }
}

async function jobDirsIn(jobsDir: string): Promise<string[]> {
  try {
    const entries = await readdir(jobsDir, { withFileTypes: true });
    const dirs = await Promise.all(entries.filter((entry) => entry.isDirectory()).map(async (entry) => {
      const jobPath = path.join(jobsDir, entry.name);
      return (await exists(path.join(jobPath, 'config.json'))) || (await exists(path.join(jobPath, 'result.json')))
        ? jobPath
        : null;
    }));
    return dirs.filter((dir): dir is string => Boolean(dir));
  } catch {
    return [];
  }
}

export async function candidateJobsDirs(extraDirs: string[]): Promise<string[]> {
  const roots = await Promise.all([benchmarkJobsDirs(introRoot()), benchmarkJobsDirs(benchmarksRoot())]);
  const dirs = [...new Set(roots.flat())];
  for (const extra of extraDirs) {
    const normalized = await normalizeJobsDir(extra);
    if (normalized && (await isDir(normalized)) && !dirs.includes(normalized)) dirs.push(normalized);
  }
  return dirs;
}

export async function listJobs(extraDirs: string[]): Promise<JobSummary[]> {
  const jobsDirs = await candidateJobsDirs(extraDirs);
  const nested = await Promise.all(jobsDirs.map(jobDirsIn));
  const jobPaths = nested.flat();
  const summaries = await Promise.all(jobPaths.map(summarizeJobDir));
  return summaries
    .filter((job): job is JobSummary => Boolean(job))
    .sort((a, b) => (b.startedAt ?? '').localeCompare(a.startedAt ?? '') || a.name.localeCompare(b.name));
}
