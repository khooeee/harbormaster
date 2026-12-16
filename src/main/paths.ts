import path from 'node:path';
import { app } from 'electron';

/** The folder that holds `samples/` and `datasets/`, shared by the installed app and `npm start`. */
export function dataRoot(): string {
  return process.env.SKIPPER_DATA_ROOT || path.join(app.getPath('home'), 'skipper');
}

export function samplesRoot(): string {
  return path.join(dataRoot(), 'samples');
}

export function datasetsRoot(): string {
  return path.join(dataRoot(), 'datasets');
}

export function settingsPath(): string {
  return path.join(app.getPath('userData'), 'settings.json');
}

export function ephemeralPath(): string {
  return path.join(app.getPath('userData'), 'ephemeral.json');
}
