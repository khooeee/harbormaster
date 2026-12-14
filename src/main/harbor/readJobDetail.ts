import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import type { JobDetail } from '../../shared/jobDetail';
import type { TrialSummary } from '../../shared/trialSummary';
import { readJsonFile } from './jsonFile';
import type { HarborLock } from './jobJson';
import { readTailText } from './textFile';
import { list, text } from './unknown';
import { summarizeJobDir } from './summarizeJob';
import { summarizeTrialDir } from './summarizeTrial';

async function isDir(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
}

async function isFile(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
}

async function trialDirsInJob(jobPath: string): Promise<string[]> {
  try {
    const entries = await readdir(jobPath, { withFileTypes: true });
    const dirs = await Promise.all(entries.filter((entry) => entry.isDirectory()).map(async (entry) => {
      const trialPath = path.join(jobPath, entry.name);
      return (await isDir(path.join(trialPath, 'agent'))) ||
        (await isDir(path.join(trialPath, 'verifier'))) ||
        (await isFile(path.join(trialPath, 'result.json')))
        ? trialPath
        : null;
    }));
    return dirs.filter((dir): dir is string => Boolean(dir)).sort();
  } catch {
    return [];
  }
}

function pendingTrial(jobPath: string, taskName: string): TrialSummary {
  return {
    name: taskName,
    taskName,
    path: path.join(jobPath, taskName),
    status: 'pending',
    reward: null,
    exception: null,
    startedAt: null,
    finishedAt: null,
    durationMs: null,
    inputTokens: null,
    outputTokens: null,
    episodes: null,
  };
}

export async function readJobDetail(jobPath: string): Promise<JobDetail> {
  const summary = await summarizeJobDir(jobPath);
  if (!summary) throw new Error(`Not a Harbor job: ${jobPath}`);

  const [lock, jobLog, trialPaths] = await Promise.all([
    readJsonFile<HarborLock>(path.join(jobPath, 'lock.json')),
    readTailText(path.join(jobPath, 'job.log'), 200_000),
    trialDirsInJob(jobPath),
  ]);

  const found = await Promise.all(trialPaths.map(summarizeTrialDir));
  const lockTasks = list(lock?.trials).map((trial) => text((trial as { task?: { name?: unknown } })?.task?.name)).filter((name): name is string => Boolean(name));
  const used = new Set<string>();
  const trials: TrialSummary[] = [];

  for (const taskName of lockTasks) {
    const match = found.find((trial) => !used.has(trial.path) && (trial.taskName === taskName || trial.name.startsWith(`${taskName}__`)));
    if (match) {
      used.add(match.path);
      trials.push(match);
    } else {
      trials.push(pendingTrial(jobPath, taskName));
    }
  }
  for (const trial of found) {
    if (!used.has(trial.path)) trials.push(trial);
  }

  return {
    ...summary,
    trials,
    invocation: list(lock?.invocation).map(String),
    jobLog,
  };
}
