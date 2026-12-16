import { cpSync, existsSync } from 'node:fs';
import path from 'node:path';
import { app, dialog } from 'electron';
import { datasetsRoot } from './paths';

/**
 * Starts the datasets folder with a copy of the samples. Does nothing once the folder exists, so a
 * sample the user edits or deletes stays that way.
 * Synchronous so the window opens right after `ready`, before macOS can ask for another one.
 */
export function prepareDataFolder(): void {
  const datasets = datasetsRoot();
  if (existsSync(datasets)) return;
  const bundled = app.isPackaged ? process.resourcesPath : app.getAppPath();
  try {
    cpSync(path.join(bundled, 'samples'), datasets, { recursive: true });
  } catch (error) {
    dialog.showErrorBox(`Skipper could not set up ${datasets}`, error instanceof Error ? error.message : String(error));
  }
}
