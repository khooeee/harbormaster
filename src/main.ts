import { app, BrowserWindow } from 'electron';
import { applyDevDockIcon } from './main/applyDevDockIcon';
import { createWindow } from './main/createWindow';
import { registerIpc } from './main/registerIpc';
import { EphemeralStore } from './main/ephemeral';
import { prepareDataFolder } from './main/prepareDataFolder';
import { HarborRunner } from './main/runner/HarborRunner';
import { SettingsStore } from './main/settings';
import { shellEnv } from './main/shellEnv/shellEnv';
import { showTooltipsImmediately } from './main/showTooltipsImmediately';
import { confirmQuit } from './main/training/confirmQuit';
import { ModelServer } from './main/training/ModelServer';
import { RemoteJobs } from './main/training/RemoteJobs';
import { registerTrainingIpc } from './main/training/registerTrainingIpc';
import { TrainingRunner } from './main/training/TrainingRunner';
import { TrainingStore } from './main/training/TrainingStore';

app.setName('Skipper');

const settings = new SettingsStore();
const ephemeral = new EphemeralStore();
const runner = new HarborRunner();
const trainings = new TrainingStore();
const notifyTrainingChanged = () => {
  for (const window of BrowserWindow.getAllWindows()) window.webContents.send('training:changed', {});
};
const trainer = new TrainingRunner(trainings, new RemoteJobs(trainings, settings, notifyTrainingChanged), notifyTrainingChanged);
const modelServer = new ModelServer(trainings, notifyTrainingChanged);
let mainWindow: BrowserWindow | null = null;

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });

  void shellEnv.get();
  void app.whenReady().then(() => {
    applyDevDockIcon();
    showTooltipsImmediately();
    prepareDataFolder();
    registerIpc({ settings, ephemeral, runner });
    registerTrainingIpc({ store: trainings, trainer, modelServer, runner, notifyChanged: notifyTrainingChanged });
    mainWindow = createWindow();
    mainWindow.on('closed', () => {
      mainWindow = null;
    });
  });

  app.on('window-all-closed', () => app.quit());

  app.on('before-quit', (event) => {
    if (trainer.isRunning() && !confirmQuit()) {
      event.preventDefault();
      return;
    }
    trainer.shutdown();
    modelServer.stop();
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      mainWindow = createWindow();
    }
  });
}
