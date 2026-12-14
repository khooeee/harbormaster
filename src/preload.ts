import { contextBridge, ipcRenderer } from 'electron';
import type { HarborApi } from './shared/harborApi';
import type { HarborEvents } from './shared/harborEvents';

function subscribe<K extends keyof HarborEvents>(channel: K, cb: (payload: HarborEvents[K]) => void): () => void {
  const listener = (_event: Electron.IpcRendererEvent, payload: HarborEvents[K]) => cb(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

const api: HarborApi = {
  listJobs: () => ipcRenderer.invoke('jobs:list'),
  getJob: (jobPath) => ipcRenderer.invoke('jobs:detail', jobPath),
  getTrial: (trialPath) => ipcRenderer.invoke('trial:detail', trialPath),
  listRuns: () => ipcRenderer.invoke('runs:list'),
  startRun: (request) => ipcRenderer.invoke('runs:start', request),
  resumeJob: (jobPath) => ipcRenderer.invoke('runs:resume', jobPath),
  stopRun: (id) => ipcRenderer.invoke('runs:stop', id),
  pickFolder: (startPath) => ipcRenderer.invoke('dialog:pickFolder', startPath),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  getPaths: () => ipcRenderer.invoke('paths:get'),
  updateSettings: (patch) => ipcRenderer.invoke('settings:update', patch),
  getEphemeral: () => ipcRenderer.invoke('ephemeral:get'),
  updateEphemeral: (patch) => ipcRenderer.invoke('ephemeral:update', patch),
  openSettings: () => ipcRenderer.invoke('settings:open'),
  onRunChunk: (cb) => subscribe('run:chunk', cb),
  onRunState: (cb) => subscribe('run:state', cb),
  onJobsChanged: (cb) => subscribe('jobs:changed', () => cb()),
};

contextBridge.exposeInMainWorld('harbor', api);
