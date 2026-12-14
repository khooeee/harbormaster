import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { dialog, ipcMain, shell } from 'electron';
import type { AppSettings } from '../shared/settings';
import type { EphemeralState } from '../shared/ephemeral';
import type { RunRequest } from '../shared/runRequest';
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
