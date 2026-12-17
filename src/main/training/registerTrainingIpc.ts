import { dialog, ipcMain } from 'electron';
import { SERVED_MODEL_API_BASE, type ModelVariant, type ServedModel } from '../../shared/servedModel';
import type { TrainingRequest } from '../../shared/trainingRequest';
import { registerChatIpc } from '../chat/registerChatIpc';
import type { HarborRunner } from '../runner/HarborRunner';
import { isPortOpen } from './isPortOpen';
import { localDevice } from './localDevice';
import type { ModelServer } from './ModelServer';
import { readTrainingRun } from './readTrainingRun';
import type { TrainingRunner } from './TrainingRunner';
import type { TrainingStore } from './TrainingStore';

/** The local model server that New run points at by default. */
const USUAL_SERVER_PORT = 9931;

export function registerTrainingIpc({
  store,
  trainer,
  modelServer,
  runner,
  notifyChanged,
}: {
  store: TrainingStore;
  trainer: TrainingRunner;
  modelServer: ModelServer;
  runner: HarborRunner;
  notifyChanged: () => void;
}): void {
  const assertNotTesting = () => {
    const testing = runner.list().some((run) => run.status === 'running' && run.command.includes(`api_base=${SERVED_MODEL_API_BASE}`));
    if (testing) throw new Error('A run is still testing a model. Stop it or wait for it to finish.');
  };
  const chats = registerChatIpc(store, modelServer, assertNotTesting);
  const assertModelIdle = () => {
    assertNotTesting();
    chats.assertIdle();
  };

  ipcMain.handle('training:list', async () => (await store.list()).map((training) => {
    if (!trainer.isRunning()) trainer.remote.watch(training);
    return trainer.current(training);
  }));
  ipcMain.handle('training:get', async (_event, id: string) => {
    const detail = await store.detail(id);
    return detail?.remote ? trainer.remote.detail(detail) : detail && trainer.current(detail);
  });
  ipcMain.handle('training:localDevice', () => localDevice());
  ipcMain.handle('training:checkHost', (_event, host: string) => trainer.remote.check(host));
  ipcMain.handle('training:download', (_event, id: string) => trainer.remote.download(id));
  ipcMain.handle('training:otherServerRunning', () => isPortOpen(USUAL_SERVER_PORT));
  ipcMain.handle('training:readRuns', (_event, jobPaths: string[], maxTokens: number) =>
    Promise.all(jobPaths.map((jobPath) => readTrainingRun(jobPath, maxTokens))));

  ipcMain.handle('training:start', async (_event, request: TrainingRequest) => {
    assertModelIdle();
    // Frees the memory a tested model holds.
    modelServer.stop();
    return trainer.start(request);
  });
  ipcMain.handle('training:stop', (_event, id: string) => trainer.stop(id));

  ipcMain.handle('training:remove', async (_event, id: string) => {
    try {
      const training = await store.read(id);
      if (!training) return true;
      if (trainer.current(training).status === 'running') throw new Error('This training is still running. Stop it first.');
      const isServed = modelServer.served()?.trainingId === id;
      if (isServed) assertModelIdle();
      const confirmed = await dialog.showMessageBox({
        type: 'warning',
        buttons: ['Delete', 'Cancel'],
        defaultId: 1,
        cancelId: 1,
        message: `Delete training ${id}?`,
        detail: training.remote && await trainer.remote.saved(training.remote.host)
          ? `This permanently deletes the examples, model and saved chats here and on ${training.remote.host}. Test runs are kept.`
          : 'This permanently deletes its trained model and saved chats. Runs that tested it are kept.',
      });
      if (confirmed.response !== 0) return false;
      if (isServed) modelServer.stop();
      if (training.remote) await trainer.remote.remove(training.remote);
      await store.remove(id);
      notifyChanged();
      return true;
    } catch (error) {
      await dialog.showMessageBox({ type: 'error', message: 'Delete failed', detail: error instanceof Error ? error.message : String(error) });
      return false;
    }
  });

  const startModel = async (id: string, variant: ModelVariant) => {
    if (variant !== 'trained' && variant !== 'original') throw new Error('Unknown model.');
    if (trainer.isRunning() || (await store.list()).some((item) => item.remote && item.status === 'running')) {
      throw new Error('A training is running. Stop it or wait for it to finish.');
    }
    assertModelIdle();
    const training = await store.read(id);
    if (!training) throw new Error('This training is no longer on disk.');
    if (training.remote) {
      await trainer.remote.requireHost(training.remote.host);
    } else {
      const { device, problem } = await localDevice();
      if (problem) throw new Error(problem);
      if ((training.device ?? 'mac') !== device) throw new Error('Use the original training machine to test this model.');
    }
    return modelServer.start(training, variant);
  };
  // A chat may be reopened while the model is still loading.
  let loading: { id: string; variant: ModelVariant; promise: Promise<ServedModel> } | null = null;
  ipcMain.handle('training:serve', async (_event, id: string, variant: ModelVariant) => {
    if (loading) {
      if (loading.id === id && loading.variant === variant) return loading.promise;
      throw new Error('Another model is starting. Wait for it to finish.');
    }
    const served = modelServer.served();
    if (served?.trainingId === id && served.variant === variant && served.status === 'ready') return served;
    loading = { id, variant, promise: startModel(id, variant) };
    try {
      return await loading.promise;
    } finally {
      loading = null;
    }
  });
  ipcMain.handle('training:served', () => modelServer.served());
  ipcMain.handle('training:stopServing', () => {
    assertModelIdle();
    modelServer.stop();
  });
}
