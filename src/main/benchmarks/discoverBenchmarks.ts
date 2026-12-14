import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import type { BenchmarkDetail, BenchmarkSummary, BenchmarkTaskEntry } from '../../shared/benchmark';
import { parseDatasetManifest } from '../../shared/datasetManifest';
import { benchmarksRoot, introRoot } from '../paths';

const DATASET_MANIFEST = 'dataset.toml';
const TASK_CONFIG = 'task.toml';

async function exists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

async function dirName(path: string): Promise<string> {
  return path.split('/').filter(Boolean).pop() ?? path;
}

export async function readTaskName(taskDir: string): Promise<string> {
  try {
    const toml = await readFile(path.join(taskDir, TASK_CONFIG), 'utf8');
    const match = toml.match(/\[task\][\s\S]*?name\s*=\s*"((?:[^"\\]|\\.)*)"/);
    return match?.[1] ?? (await dirName(taskDir));
  } catch {
    return dirName(taskDir);
  }
}

async function taskDirsIn(dir: string): Promise<string[]> {
  const candidates: string[] = [];
  try {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      if (entry.isDirectory() && !entry.name.startsWith('.')) candidates.push(path.join(dir, entry.name));
    }
  } catch {
    return [];
  }
  const withTasks = await Promise.all(candidates.map(async (candidate) => ((await exists(path.join(candidate, TASK_CONFIG))) ? candidate : null)));
  return withTasks.filter((candidate): candidate is string => Boolean(candidate));
}

async function localTaskEntries(dir: string): Promise<BenchmarkTaskEntry[]> {
  const dirs = await taskDirsIn(dir);
  const nested = await taskDirsIn(path.join(dir, 'tasks'));
  const all = [...dirs, ...nested];
  return Promise.all(all.map(async (taskDir) => ({ name: await readTaskName(taskDir), digest: null, path: taskDir })));
}

async function summarizeBenchmark(dir: string): Promise<BenchmarkSummary | null> {
  const fallbackName = await dirName(dir);
  const manifestPath = path.join(dir, DATASET_MANIFEST);
  if (await exists(manifestPath)) {
    try {
      const manifest = parseDatasetManifest(await readFile(manifestPath, 'utf8'));
      return {
        path: dir,
        name: manifest.name || fallbackName,
        kind: 'dataset',
        description: manifest.description,
        taskCount: manifest.tasks.length,
      };
    } catch {
      return { path: dir, name: fallbackName, kind: 'dataset', description: '', taskCount: 0 };
    }
  }
  if (await exists(path.join(dir, TASK_CONFIG))) {
    return { path: dir, name: await readTaskName(dir), kind: 'task', description: '', taskCount: 1 };
  }
  const local = await localTaskEntries(dir);
  if (local.length === 0) return null;
  return { path: dir, name: fallbackName, kind: 'group', description: '', taskCount: local.length };
}

async function benchmarksIn(root: string): Promise<BenchmarkSummary[]> {
  let entries;
  try {
    entries = await readdir(root, { withFileTypes: true });
  } catch {
    return [];
  }
  const dirs = entries.filter((entry) => entry.isDirectory() && !entry.name.startsWith('.')).map((entry) => path.join(root, entry.name));
  const summaries = await Promise.all(dirs.map(summarizeBenchmark));
  return summaries.filter((summary): summary is BenchmarkSummary => Boolean(summary));
}

export async function listBenchmarks(): Promise<BenchmarkSummary[]> {
  const all = [...(await benchmarksIn(introRoot())), ...(await benchmarksIn(benchmarksRoot()))];
  return all.sort((a, b) => a.path.localeCompare(b.path));
}

export async function readBenchmarkDetail(dir: string): Promise<BenchmarkDetail | null> {
  const summary = await summarizeBenchmark(dir);
  if (!summary) return null;
  const manifestPath = path.join(dir, DATASET_MANIFEST);
  const tasks: BenchmarkTaskEntry[] = [];

  if (await exists(manifestPath)) {
    try {
      const manifest = parseDatasetManifest(await readFile(manifestPath, 'utf8'));
      for (const ref of manifest.tasks) {
        tasks.push({ name: ref.name, digest: ref.digest, path: null });
      }
    } catch {
      // unreadable manifest; local scan below still applies
    }
  }

  for (const entry of await localTaskEntries(dir)) {
    const existing = tasks.find((task) => task.path === entry.path || (entry.name && task.name === entry.name));
    if (existing) {
      existing.path = entry.path;
    } else {
      tasks.push(entry);
    }
  }

  return { ...summary, tasks, manifestPath: (await exists(manifestPath)) ? manifestPath : null };
}

export async function expandAddPaths(picked: string[]): Promise<string[]> {
  const out = new Set<string>();
  for (const dir of picked) {
    if ((await exists(path.join(dir, TASK_CONFIG))) || (await exists(path.join(dir, DATASET_MANIFEST)))) {
      out.add(dir);
      continue;
    }
    for (const taskDir of [...(await taskDirsIn(dir)), ...(await taskDirsIn(path.join(dir, 'tasks')))]) {
      out.add(taskDir);
    }
  }
  return [...out];
}

