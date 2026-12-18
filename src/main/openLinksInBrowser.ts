import { shell, type BrowserWindow } from 'electron';

/** Opens website links that ask for a new window in the user's browser instead of inside the app. */
export function openLinksInBrowser(window: BrowserWindow): void {
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) void shell.openExternal(url);
    return { action: 'deny' };
  });
}
