import type { TomlSection } from './task.ts';

/** The value of `key` in the `section` table of a parsed `task.toml`, or null. */
export function taskField(config: TomlSection[], section: string, key: string): string | null {
  const table = config.find((candidate) => candidate.name === section);
  return table?.entries.find((entry) => entry.key === key)?.value || null;
}
