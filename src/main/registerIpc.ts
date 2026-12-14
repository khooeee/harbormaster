import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { dialog, ipcMain, shell } from 'electron';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import type { AppSettings } from '../shared/settings';
import type { EphemeralState } from '../shared/ephemeral';
import type { RunRequest } from '../shared/runRequest';
import type { InitBenchmarkRequest, PublishBenchmarkRequest } from '../shared/benchmark';
import {
  harborAddArgs,
  harborCheckArgs,
  harborInitArgs,
  harborPublishArgs,
  harborRemoveArgs,
  harborSyncArgs,
} from '../shared/benchmarkArgs';
import { expandAddPaths, listBenchmarks, readBenchmarkDetail } from './benchmarks/discoverBenchmarks';
import { runBenchmarkCli } from './benchmarks/cli';
import { listJobs } from './harbor/discoverJobs';
import { readJobDetail } from './harbor/readJobDetail';
import { readTrialDetail } from './harbor/readTrialDetail';
import { benchmarksRoot, introRoot, repoRoot, settingsPath } from './paths';
import { EphemeralStore } from './ephemeral';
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

  ipcMain.handle('benchmarks:list', () => listBenchmarks());
  ipcMain.handle('benchmarks:detail', async (_event, dir: string) => readBenchmarkDetail(dir));

  ipcMain.handle('benchmarks:init', async (_event, request: InitBenchmarkRequest) => {
    await mkdir(path.dirname(request.location), { recursive: true });
    return runBenchmarkCli(harborInitArgs(request), repoRoot());
  });
  ipcMain.handle('benchmarks:addTasks', async (_event, datasetDir: string, pickedPaths: string[]) => {
    const taskPaths = await expandAddPaths(pickedPaths);
    if (taskPaths.length === 0) {
      return { ok: false, exitCode: null, stdout: '', stderr: 'No task or dataset directories found in the selection.' };
    }
    return runBenchmarkCli(harborAddArgs(datasetDir, taskPaths), repoRoot());
  });
  ipcMain.handle('benchmarks:removeTask', async (_event, datasetDir: string, taskRef: string) =>
    runBenchmarkCli(harborRemoveArgs(datasetDir, taskRef), repoRoot()));
  ipcMain.handle('benchmarks:sync', async (_event, datasetDir: string, upgrade: boolean) =>
    runBenchmarkCli(harborSyncArgs(datasetDir, upgrade), repoRoot()));
  ipcMain.handle('benchmarks:check', async (_event, taskPath: string) =>
    runner.execCli(harborCheckArgs(taskPath), taskPath));
  ipcMain.handle('benchmarks:publish', async (_event, request: PublishBenchmarkRequest) =>
    runner.execCli(harborPublishArgs(request), request.paths[0] ?? repoRoot()));

  ipcMain.handle('settings:get', () => settings.get());
  ipcMain.handle('paths:get', () => ({ repoRoot: repoRoot(), introRoot: introRoot(), benchmarksRoot: benchmarksRoot() }));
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
