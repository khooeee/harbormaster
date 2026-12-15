import { rm } from 'node:fs/promises';
import { summarizeJobDir } from './summarizeJob';

export interface JobDeletePlan {
  deletable: string[];
  skipped: string[];
}

/** Splits job folders into ones safe to delete and ones still running or unrecognized. */
export async function planJobDeletes(jobPaths: string[], isRunning: (jobPath: string) => boolean): Promise<JobDeletePlan> {
  const deletable: string[] = [];
  const skipped: string[] = [];
  for (const jobPath of jobPaths) {
    const summary = await summarizeJobDir(jobPath);
    if (!summary) skipped.push(`${jobPath} (not a job folder)`);
    else if (summary.status === 'running' || isRunning(jobPath)) skipped.push(`${summary.name} (still running)`);
    else deletable.push(jobPath);
  }
  return { deletable, skipped };
}

/** Deletes each job folder, returning one problem line per failure. */
export async function deleteJobDirs(jobPaths: string[]): Promise<string[]> {
  const problems: string[] = [];
  for (const jobPath of jobPaths) {
    try {
      await rm(jobPath, { recursive: true });
    } catch (error) {
      problems.push(`${jobPath}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return problems;
}
