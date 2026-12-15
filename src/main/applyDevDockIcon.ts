import path from 'node:path';
import { app } from 'electron';

/** Shows the app icon in the Dock under `npm start`. Packaged builds get it from the app bundle. */
export function applyDevDockIcon(): void {
  if (app.isPackaged) return;
  app.dock?.setIcon(path.join(app.getAppPath(), 'assets', 'icon.png'));
}
