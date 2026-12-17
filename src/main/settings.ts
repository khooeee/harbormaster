import { readFileSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { AppSettings, Theme } from '../shared/settings';
import { validHost } from '../shared/trainingTarget';
import { settingsPath } from './paths';

const DEFAULT_SETTINGS: AppSettings = { jobDirs: [], remoteMachines: [], theme: 'dark' };

export function readThemeSync(): Theme {
  try {
    const parsed = JSON.parse(readFileSync(settingsPath(), 'utf8')) as Partial<AppSettings>;
    return parsed.theme === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export class SettingsStore {
  private settings: AppSettings = DEFAULT_SETTINGS;
  private loaded = false;

  async get(): Promise<AppSettings> {
    if (!this.loaded) await this.load();
    return this.settings;
  }

  async update(patch: Partial<AppSettings>): Promise<AppSettings> {
    if (patch.remoteMachines && !patch.remoteMachines.every(validHost)) throw new Error('Invalid SSH host.');
    this.settings = { ...(await this.get()), ...patch };
    await this.save();
    return this.settings;
  }

  private async load(): Promise<void> {
    try {
      const raw = await readFile(settingsPath(), 'utf8');
      const parsed = JSON.parse(raw) as Partial<AppSettings>;
      this.settings = {
        remoteMachines: Array.isArray(parsed.remoteMachines) ? parsed.remoteMachines.filter(validHost) : [],
        jobDirs: Array.isArray(parsed.jobDirs) ? parsed.jobDirs.filter((dir): dir is string => typeof dir === 'string') : [],
        theme: parsed.theme === 'light' ? 'light' : 'dark',
      };
    } catch {
      this.settings = DEFAULT_SETTINGS;
    }
    this.loaded = true;
  }

  private async save(): Promise<void> {
    const file = settingsPath();
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, JSON.stringify(this.settings, null, 2), 'utf8');
  }
}
