import path from 'node:path';
import { app } from 'electron';

/** The folder that holds `datasets/` and `trainings/`, shared by the installed app and `npm start`. */
export function dataRoot(): string {
  return process.env.SKIPPER_DATA_ROOT || path.join(app.getPath('home'), 'skipper');
}

export function datasetsRoot(): string {
  return path.join(dataRoot(), 'datasets');
}

export function trainingsRoot(): string {
  return path.join(dataRoot(), 'trainings');
}

export function settingsPath(): string {
  return path.join(app.getPath('userData'), 'settings.json');
}

export function ephemeralPath(): string {
  return path.join(app.getPath('userData'), 'ephemeral.json');
}

/** Tasks downloaded for registry datasets. Outside `datasets/` so they are not listed as local datasets. */
export function registryTasksRoot(): string {
  return path.join(dataRoot(), 'registry');
}
