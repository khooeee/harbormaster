import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { dialog, ipcMain, shell } from 'electron';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import type { AppSettings } from '../shared/settings';
import type { EphemeralState } from '../shared/ephemeral';
import type { RunRequest } from '../shared/runRequest';
import type { InitRequest, PublishRequest } from '../shared/dataset';
import { isInside } from '../shared/isInside';
import {
  harborAddArgs,
  harborCheckArgs,
  harborInitArgs,
  harborPublishArgs,
  harborRemoveArgs,
  harborSyncArgs,
} from '../shared/datasetArgs';
import { expandAddPaths, listDatasets, readDatasetDetail } from './datasets/discoverDatasets';
import { runHarborCli } from './datasets/cli';
import { deleteDatasetDir } from './datasets/deleteDataset';
import { deleteJobDirs, planJobDeletes } from './harbor/deleteJobs';
import { listJobs } from './harbor/discoverJobs';
import { readJobDetail } from './harbor/readJobDetail';
import { readTrialDetail } from './harbor/readTrialDetail';
import { datasetsRoot, repoRoot, samplesRoot, settingsPath } from './paths';
import { EphemeralStore } from './ephemeral';
import { fetchDatasetVersions } from './registry/fetchDatasetVersions';
import { listRegistryDatasets } from './registry/listRegistryDatasets';
import { HarborRunner } from './runner/HarborRunner';
import { SettingsStore } from './settings';

const execFileAsync = promisify(execFile);

export function registerIpc({
  settings,
  ephemeral,
  runner,
}: {
  settings: SettingsStore;
  ephemeral: EphemeralStore;
  runner: HarborRunner;
}): void {
  ipcMain.handle('jobs:list', async () => listJobs((await settings.get()).jobDirs));
  ipcMain.handle('jobs:detail', async (_event, jobPath: string) => readJobDetail(jobPath));
  ipcMain.handle('trial:detail', async (_event, trialPath: string) => readTrialDetail(trialPath));

  ipcMain.handle('runs:list', () => runner.list());
  ipcMain.handle('runs:start', async (_event, request: RunRequest) => runner.startRun(request));
  ipcMain.handle('runs:resume', async (_event, jobPath: string) => runner.resumeJob(jobPath));
  ipcMain.handle('runs:stop', async (_event, id: string) => runner.stop(id));

  const reportDeleteError = async (error: unknown) => {
    await dialog.showMessageBox({
      type: 'error',
      message: 'Delete failed',
      detail: error instanceof Error ? error.message : String(error),
    });
  };

  ipcMain.handle('jobs:delete', async (_event, jobPaths: string[], label: string) => {
    try {
      const isRunning = (jobPath: string) =>
        runner.list().some((run) => run.status === 'running' && run.jobPath === jobPath);
      const plan = await planJobDeletes(jobPaths, isRunning);
      if (plan.deletable.length === 0) {
        await dialog.showMessageBox({
          type: 'info',
          message: 'Nothing to delete',
          detail: plan.skipped.join('\n') || 'No saved runs found.',
        });
        return;
      }
      const count = plan.deletable.length;
      const confirmed = await dialog.showMessageBox({
        type: 'warning',
        buttons: ['Delete', 'Cancel'],
        defaultId: 1,
        cancelId: 1,
        message: count === 1 ? `Delete run of ${label}?` : `Delete ${count} runs of ${label}?`,
        detail: [
          `This permanently deletes ${count === 1 ? 'the job folder' : `${count} job folders`}.`,
          plan.skipped.length > 0 ? `${plan.skipped.length} still running and will be kept.` : '',
        ].filter(Boolean).join('\n'),
      });
      if (confirmed.response !== 0) return;
      const problems = await deleteJobDirs(plan.deletable);
      if (problems.length > 0) {
        await dialog.showMessageBox({ type: 'error', message: 'Some runs could not be deleted', detail: problems.join('\n') });
      }
      runner.notifyJobsChanged();
    } catch (error) {
      await reportDeleteError(error);
    }
  });

  ipcMain.handle('datasets:delete', async (_event, dir: string, label: string) => {
    try {
      const runningDirs = runner
        .list()
        .filter((run) => run.status === 'running')
        .map((run) => run.jobsDir)
        .filter((jobsDir): jobsDir is string => Boolean(jobsDir));
      if (runningDirs.some((jobsDir) => isInside(jobsDir, dir))) {
        throw new Error('A run of this dataset is still in progress. Stop it first.');
      }
      const jobs = await listJobs((await settings.get()).jobDirs);
      const inside = jobs.filter((job) => isInside(job.path, dir));
      const runningOnDisk = inside.filter((job) => job.status === 'running');
      if (runningOnDisk.length > 0) {
        throw new Error(`${runningOnDisk.length} run${runningOnDisk.length === 1 ? ' is' : 's are'} still in progress. Stop ${runningOnDisk.length === 1 ? 'it' : 'them'} first.`);
      }
      const confirmed = await dialog.showMessageBox({
        type: 'warning',
        buttons: ['Delete', 'Cancel'],
        defaultId: 1,
        cancelId: 1,
        message: `Delete dataset ${label}?`,
        detail: `This permanently deletes ${dir} and its ${inside.length} saved run${inside.length === 1 ? '' : 's'}.`,
      });
      if (confirmed.response !== 0) return;
      await deleteDatasetDir(dir);
      runner.notifyJobsChanged();
    } catch (error) {
      await reportDeleteError(error);
    }
  });

  ipcMain.handle('dialog:pickFolder', async (_event, startPath?: string) => {
    const options = {
      properties: ['openDirectory' as const],
      ...(startPath ? { defaultPath: startPath } : {}),
    };
    const result = await dialog.showOpenDialog(options);
    return result.canceled ? null : result.filePaths[0] ?? null;
  });

  ipcMain.handle('dialog:pickFolders', async (_event, startPath?: string) => {
    const options = {
      properties: ['openDirectory' as const, 'multiSelections' as const],
      ...(startPath ? { defaultPath: startPath } : {}),
    };
    const result = await dialog.showOpenDialog(options);
    return result.canceled ? null : result.filePaths;
  });

  ipcMain.handle('datasets:list', () => listDatasets());
  ipcMain.handle('datasets:detail', async (_event, dir: string) => readDatasetDetail(dir));

  ipcMain.handle('registry:list', (_event, refresh: boolean) => listRegistryDatasets(refresh));
  ipcMain.handle('registry:versions', (_event, dataset: string) => fetchDatasetVersions(dataset));

  ipcMain.handle('datasets:init', async (_event, request: InitRequest) => {
    await mkdir(path.dirname(request.location), { recursive: true });
    return runHarborCli(harborInitArgs(request), repoRoot());
  });
  ipcMain.handle('datasets:addTasks', async (_event, datasetDir: string, pickedPaths: string[]) => {
    const taskPaths = await expandAddPaths(pickedPaths);
    if (taskPaths.length === 0) {
      return { ok: false, exitCode: null, stdout: '', stderr: 'No task or dataset directories found in the selection.' };
    }
    return runHarborCli(harborAddArgs(datasetDir, taskPaths), repoRoot());
  });
  ipcMain.handle('datasets:removeTask', async (_event, datasetDir: string, taskRef: string) =>
    runHarborCli(harborRemoveArgs(datasetDir, taskRef), repoRoot()));
  ipcMain.handle('datasets:sync', async (_event, datasetDir: string, upgrade: boolean) =>
    runHarborCli(harborSyncArgs(datasetDir, upgrade), repoRoot()));
  ipcMain.handle('datasets:check', async (_event, taskPath: string) =>
    runner.execCli(harborCheckArgs(taskPath), taskPath));
  ipcMain.handle('datasets:publish', async (_event, request: PublishRequest) =>
    runner.execCli(harborPublishArgs(request), request.paths[0] ?? repoRoot()));

  ipcMain.handle('settings:get', () => settings.get());
  ipcMain.handle('paths:get', () => ({ repoRoot: repoRoot(), samplesRoot: samplesRoot(), datasetsRoot: datasetsRoot() }));
  ipcMain.handle('settings:update', async (_event, patch: Partial<AppSettings>) => settings.update(patch));
  ipcMain.handle('ephemeral:get', () => ephemeral.get());
  ipcMain.handle('ephemeral:update', async (_event, patch: Partial<EphemeralState>) => ephemeral.update(patch));
  ipcMain.handle('settings:open', async () => {
    await settings.update({});
    const file = settingsPath();
    if (process.platform === 'darwin') {
      await execFileAsync('open', ['-a', 'Grok Build', file]);
    } else {
      await shell.openPath(file);
    }
  });
}
