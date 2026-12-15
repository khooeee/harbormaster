import { systemPreferences } from 'electron';

/**
 * Removes the 1.5 s macOS hover delay from every native (`title`) tooltip in the app.
 * AppKit reads the delay when the first tooltip is set up, so call this before creating a window.
 */
export function showTooltipsImmediately(): void {
  if (process.platform !== 'darwin') return;
  systemPreferences.registerDefaults({ NSInitialToolTipDelay: 0 });
}
