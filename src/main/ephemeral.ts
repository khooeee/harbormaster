import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { EphemeralState } from '../shared/ephemeral';
import { ephemeralPath } from './paths';

const DEFAULT_STATE: EphemeralState = {};

export class EphemeralStore {
  private state: EphemeralState = DEFAULT_STATE;
  private loaded = false;

  async get(): Promise<EphemeralState> {
    if (!this.loaded) await this.load();
    return this.state;
  }

  async update(patch: Partial<EphemeralState>): Promise<EphemeralState> {
    this.state = { ...(await this.get()), ...patch };
    await this.save();
    return this.state;
  }

  private async load(): Promise<void> {
    try {
      const raw = await readFile(ephemeralPath(), 'utf8');
      const parsed = JSON.parse(raw) as Partial<EphemeralState>;
      this.state = {
        sidebarWidth: typeof parsed.sidebarWidth === 'number' ? parsed.sidebarWidth : undefined,
        inspectorWidth: typeof parsed.inspectorWidth === 'number' ? parsed.inspectorWidth : undefined,
        taskFileListWidth: typeof parsed.taskFileListWidth === 'number' ? parsed.taskFileListWidth : undefined,
      };
    } catch {
      this.state = DEFAULT_STATE;
    }
    this.loaded = true;
  }

  private async save(): Promise<void> {
    const file = ephemeralPath();
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, JSON.stringify(this.state, null, 2), 'utf8');
  }
}
