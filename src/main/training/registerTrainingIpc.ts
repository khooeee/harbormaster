import { dialog, ipcMain } from 'electron';
import { SERVED_MODEL_API_BASE, type ModelVariant } from '../../shared/servedModel';
import type { TrainingRequest } from '../../shared/trainingRequest';
import type { HarborRunner } from '../runner/HarborRunner';
import { isPortOpen } from './isPortOpen';
import type { ModelServer } from './ModelServer';
import { readTrainingRun } from './readTrainingRun';
import { trainingProblem } from './trainingProblem';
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
  const assertModelIdle = () => {
    const testing = runner.list().some((run) => run.status === 'running' && run.command.includes(`api_base=${SERVED_MODEL_API_BASE}`));
    if (testing) throw new Error('A run is still testing a model. Stop it or wait for it to finish.');
  };

  ipcMain.handle('training:list', async () => (await store.list()).map((training) => trainer.current(training)));
  ipcMain.handle('training:get', async (_event, id: string) => {
    const detail = await store.detail(id);
    return detail && trainer.current(detail);
  });
  ipcMain.handle('training:problem', () => trainingProblem());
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
      if (!training) return;
      if (trainer.current(training).status === 'running') throw new Error('This training is still running. Stop it first.');
      const isServed = modelServer.served()?.trainingId === id;
      if (isServed) assertModelIdle();
      const confirmed = await dialog.showMessageBox({
        type: 'warning',
        buttons: ['Delete', 'Cancel'],
        defaultId: 1,
        cancelId: 1,
        message: `Delete training ${id}?`,
        detail: 'This permanently deletes its trained model. Runs that tested it are kept.',
      });
      if (confirmed.response !== 0) return;
      if (isServed) modelServer.stop();
      await store.remove(id);
      notifyChanged();
    } catch (error) {
      await dialog.showMessageBox({ type: 'error', message: 'Delete failed', detail: error instanceof Error ? error.message : String(error) });
    }
  });

  ipcMain.handle('training:serve', async (_event, id: string, variant: ModelVariant) => {
    const served = modelServer.served();
    if (served?.trainingId === id && served.variant === variant && served.status === 'ready') return served;
    const problem = await trainingProblem();
    if (problem) throw new Error(problem);
    if (trainer.isRunning()) throw new Error('A training is running. Stop it or wait for it to finish.');
    assertModelIdle();
    const training = await store.read(id);
    if (!training) throw new Error('This training is no longer on disk.');
    return modelServer.start(training, variant);
  });
  ipcMain.handle('training:served', () => modelServer.served());
  ipcMain.handle('training:stopServing', () => {
    assertModelIdle();
    modelServer.stop();
  });
}
