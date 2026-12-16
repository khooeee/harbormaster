import { cpSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { app, dialog } from 'electron';
import { dataRoot, datasetsRoot, samplesRoot } from './paths';

/**
 * Creates the installed app's data folder and puts the bundled samples in it. Runs write next to
 * their dataset, so samples cannot be used from inside the app. An existing `samples/` is left alone.
 * Synchronous so the window opens right after `ready`, before macOS can ask for another one.
 */
export function prepareDataFolder(): void {
  if (!app.isPackaged) return;
  try {
    mkdirSync(datasetsRoot(), { recursive: true });
    if (existsSync(samplesRoot())) return;
    cpSync(path.join(process.resourcesPath, 'samples'), samplesRoot(), { recursive: true });
  } catch (error) {
    dialog.showErrorBox(`Skipper could not set up ${dataRoot()}`, error instanceof Error ? error.message : String(error));
  }
}
