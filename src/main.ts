import { app, BrowserWindow } from 'electron';
import { createWindow } from './main/createWindow';
import { registerIpc } from './main/registerIpc';
import { HarborRunner } from './main/runner/HarborRunner';
import { SettingsStore } from './main/settings';

app.setName('Harbormaster');

const settings = new SettingsStore();
const runner = new HarborRunner();
let mainWindow: BrowserWindow | null = null;

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });

  void app.whenReady().then(() => {
    registerIpc({ settings, runner });
    mainWindow = createWindow();
    mainWindow.on('closed', () => {
      mainWindow = null;
    });
  });

  app.on('window-all-closed', () => app.quit());

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      mainWindow = createWindow();
    }
  });
}
