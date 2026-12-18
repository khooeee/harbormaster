import { contextBridge, ipcRenderer } from 'electron';
import type { ChatApi } from './shared/chatApi';
import type { HarborApi } from './shared/harborApi';
import type { HarborEvents } from './shared/harborEvents';
import type { Theme } from './shared/settings';
import type { TrainingApi } from './shared/trainingApi';

const theme = ipcRenderer.sendSync('settings:theme') as Theme;
const applyTheme = () => {
  document.documentElement.dataset.theme = theme;
};
if (document.documentElement) applyTheme();
else document.addEventListener('DOMContentLoaded', applyTheme);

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
  deleteJobs: (jobPaths, label) => ipcRenderer.invoke('jobs:delete', jobPaths, label),
  deleteDataset: (dir, label) => ipcRenderer.invoke('datasets:delete', dir, label),
  pickFolder: (startPath) => ipcRenderer.invoke('dialog:pickFolder', startPath),
  listDatasets: () => ipcRenderer.invoke('datasets:list'),
  listRegistryDatasets: (refresh) => ipcRenderer.invoke('registry:list', refresh),
  listDatasetVersions: (dataset) => ipcRenderer.invoke('registry:versions', dataset),
  getDataset: (path) => ipcRenderer.invoke('datasets:detail', path),
  listRegistryTasks: (dataset) => ipcRenderer.invoke('registry:tasks', dataset),
  downloadRegistryTasks: (dataset) => ipcRenderer.invoke('registry:downloadTasks', dataset),
  getTask: (taskDir) => ipcRenderer.invoke('tasks:detail', taskDir),
  readTaskFile: (taskDir, relativePath) => ipcRenderer.invoke('tasks:file', taskDir, relativePath),
  init: (request) => ipcRenderer.invoke('datasets:init', request),
  addDatasetTasks: (datasetDir, taskPaths) => ipcRenderer.invoke('datasets:addTasks', datasetDir, taskPaths),
  removeDatasetTask: (datasetDir, taskRef) => ipcRenderer.invoke('datasets:removeTask', datasetDir, taskRef),
  syncDataset: (datasetDir, upgrade) => ipcRenderer.invoke('datasets:sync', datasetDir, upgrade),
  checkTask: (taskPath) => ipcRenderer.invoke('datasets:check', taskPath),
  pickFolders: (startPath) => ipcRenderer.invoke('dialog:pickFolders', startPath),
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

const training: TrainingApi = {
  list: () => ipcRenderer.invoke('training:list'),
  get: (id) => ipcRenderer.invoke('training:get', id),
  localDevice: () => ipcRenderer.invoke('training:localDevice'),
  checkHost: (host) => ipcRenderer.invoke('training:checkHost', host),
  download: (id) => ipcRenderer.invoke('training:download', id),
  otherServerRunning: () => ipcRenderer.invoke('training:otherServerRunning'),
  readRuns: (jobPaths, maxTokens) => ipcRenderer.invoke('training:readRuns', jobPaths, maxTokens),
  start: (request) => ipcRenderer.invoke('training:start', request),
  stop: (id) => ipcRenderer.invoke('training:stop', id),
  remove: (id) => ipcRenderer.invoke('training:remove', id),
  serve: (id, variant) => ipcRenderer.invoke('training:serve', id, variant),
  served: () => ipcRenderer.invoke('training:served'),
  stopServing: () => ipcRenderer.invoke('training:stopServing'),
  onChanged: (cb) => subscribe('training:changed', () => cb()),
};

const chat: ChatApi = {
  list: (trainingId) => ipcRenderer.invoke('chat:list', trainingId),
  get: (target) => ipcRenderer.invoke('chat:get', target),
  rename: (target, title) => ipcRenderer.invoke('chat:rename', target, title),
  remove: (target) => ipcRenderer.invoke('chat:remove', target),
  send: (target, text) => ipcRenderer.invoke('chat:send', target, text),
  stop: (id) => ipcRenderer.invoke('chat:stop', id),
  onChanged: (cb) => subscribe('chat:changed', cb),
  onChunk: (cb) => subscribe('chat:chunk', cb),
};

contextBridge.exposeInMainWorld('chat', chat);
contextBridge.exposeInMainWorld('harbor', api);
contextBridge.exposeInMainWorld('training', training);
