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

app.setName('Skipper');

const settings = new SettingsStore();
const ephemeral = new EphemeralStore();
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

  void shellEnv.get();
  void app.whenReady().then(() => {
    applyDevDockIcon();
    showTooltipsImmediately();
    prepareDataFolder();
    registerIpc({ settings, ephemeral, runner });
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
