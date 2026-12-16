import path from 'node:path';
import { app } from 'electron';

/**
 * The folder that holds `samples/` and `datasets/`: the repo under `npm start`, `~/skipper` in the
 * installed app, whose own files are read-only or replaced on update.
 */
export function dataRoot(): string {
  const override = process.env.SKIPPER_REPO_ROOT;
  if (override) return override;
  if (app.isPackaged) return path.join(app.getPath('home'), 'skipper');
  return path.resolve(__dirname, '..', '..');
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
