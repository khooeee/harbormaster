import { cpSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { app, dialog } from 'electron';
import { dataRoot, datasetsRoot, samplesRoot } from './paths';

/**
 * Creates the data folder and copies the samples into it. Runs write next to their dataset, so
 * samples cannot be used from inside the installed app. An existing `samples/` is left alone.
 * Synchronous so the window opens right after `ready`, before macOS can ask for another one.
 */
export function prepareDataFolder(): void {
  try {
    mkdirSync(datasetsRoot(), { recursive: true });
    if (existsSync(samplesRoot())) return;
    const bundled = app.isPackaged ? process.resourcesPath : app.getAppPath();
    cpSync(path.join(bundled, 'samples'), samplesRoot(), { recursive: true });
  } catch (error) {
    dialog.showErrorBox(`Skipper could not set up ${dataRoot()}`, error instanceof Error ? error.message : String(error));
  }
}
