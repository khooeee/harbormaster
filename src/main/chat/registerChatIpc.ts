import { BrowserWindow, dialog, ipcMain } from 'electron';
import type { ChatTarget } from '../../shared/chat';
import type { ModelServer } from '../training/ModelServer';
import type { TrainingStore } from '../training/TrainingStore';
import { ChatRunner } from './ChatRunner';
import { ChatStore } from './ChatStore';

export function registerChatIpc(trainings: TrainingStore, modelServer: ModelServer, assertNotTesting: () => void) {
  const store = new ChatStore((id) => trainings.dir(id));
  const runner = new ChatRunner({
    store,
    served: () => modelServer.served(),
    onChanged: (state) => {
      for (const window of BrowserWindow.getAllWindows()) window.webContents.send('chat:changed', state);
    },
    onChunk: (chunk) => {
      for (const window of BrowserWindow.getAllWindows()) window.webContents.send('chat:chunk', chunk);
    },
  });

  ipcMain.handle('chat:list', (_event, trainingId: string) => store.list(trainingId));
  ipcMain.handle('chat:get', (_event, target: ChatTarget) => runner.get(target));
  ipcMain.handle('chat:send', (_event, target: ChatTarget, text: string | null) => {
    assertNotTesting();
    return runner.send(target, text);
  });
  ipcMain.handle('chat:stop', (_event, id: string) => runner.stop(id));
  ipcMain.handle('chat:rename', (_event, target: ChatTarget, title: string) => {
    runner.assertIdle(target.id);
    return store.rename(target, title);
  });
  ipcMain.handle('chat:remove', async (_event, target: ChatTarget) => {
    const chat = await store.get(target);
    if (!chat) return true;
    runner.assertIdle(target.id);
    const confirmed = await dialog.showMessageBox({
      type: 'warning',
      buttons: ['Delete', 'Cancel'],
      defaultId: 1,
      cancelId: 1,
      message: `Delete chat “${chat.title}”?`,
      detail: 'This permanently deletes the conversation.',
    });
    if (confirmed.response !== 0) return false;
    runner.assertIdle(target.id);
    await store.remove(target);
    return true;
  });
  return runner;
}
