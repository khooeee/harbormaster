import path from 'node:path';
import { app } from 'electron';

export function repoRoot(): string {
  const override = process.env.HARBORMASTER_REPO_ROOT;
  if (override) return override;
  return path.resolve(__dirname, '..', '..');
}

export function introRoot(): string {
  return path.join(repoRoot(), 'intro');
}

export function benchmarksRoot(): string {
  return path.join(repoRoot(), 'benchmarks');
}

export function settingsPath(): string {
  return path.join(app.getPath('userData'), 'settings.json');
}

export function ephemeralPath(): string {
  return path.join(app.getPath('userData'), 'ephemeral.json');
}
