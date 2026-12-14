import { dialog, ipcMain } from 'electron';
import type { AppSettings } from '../shared/settings';
import type { RunRequest } from '../shared/runRequest';
import { listJobs, normalizeJobsDir } from './harbor/discoverJobs';
import { readJobDetail } from './harbor/readJobDetail';
import { readTrialDetail } from './harbor/readTrialDetail';
import { benchmarksRoot, introRoot, repoRoot } from './paths';
import { HarborRunner } from './runner/HarborRunner';
import { SettingsStore } from './settings';

export function registerIpc({ settings, runner }: { settings: SettingsStore; runner: HarborRunner }): void {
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

  ipcMain.handle('jobDirs:add', async (_event, input: string) => {
    const normalized = await normalizeJobsDir(input);
    if (!normalized) throw new Error('Choose a Harbor jobs folder, benchmark folder, or job folder.');
    const current = await settings.get();
    const jobDirs = [...new Set([...current.jobDirs, normalized])];
    await settings.update({ jobDirs });
    return settings.get();
  });

  ipcMain.handle('jobDirs:remove', async (_event, path: string) => {
    const current = await settings.get();
    await settings.update({ jobDirs: current.jobDirs.filter((dir) => dir !== path) });
    return settings.get();
  });
}
