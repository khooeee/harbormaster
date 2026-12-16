import { dialog } from 'electron';

/** Asks before quitting ends a training, which can take hours. */
export function confirmQuit(): boolean {
  const choice = dialog.showMessageBoxSync({
    type: 'warning',
    buttons: ['Stop training and quit', 'Cancel'],
    defaultId: 1,
    cancelId: 1,
    message: 'A training is still running',
    detail: 'Quitting stops it. It cannot be continued later.',
  });
  return choice === 0;
}
