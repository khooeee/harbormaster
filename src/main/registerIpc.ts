import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { dialog, ipcMain, shell } from 'electron';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import type { AppSettings } from '../shared/settings';
import type { EphemeralState } from '../shared/ephemeral';
import type { RunRequest } from '../shared/runRequest';
import type { InitRequest, PublishRequest } from '../shared/dataset';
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
