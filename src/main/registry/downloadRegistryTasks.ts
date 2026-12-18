import { mkdir, rm } from 'node:fs/promises';
import { isInside } from '../../shared/isInside';
import type { RunState } from '../../shared/runState';
import { registryTasksRoot } from '../paths';
import type { HarborRunner } from '../runner/HarborRunner';
import { registryTasksDir } from './registryTasksDir';

/** Downloads the latest version of every task in a registry dataset, replacing an earlier download. */
export async function downloadRegistryTasks(dataset: string, runner: HarborRunner): Promise<RunState> {
  const dir = registryTasksDir(dataset);
  if (dir === registryTasksRoot() || !isInside(dir, registryTasksRoot())) throw new Error(`Cannot download ${dataset} here.`);
  if (runner.list().some((run) => run.status === 'running' && run.cwd === dir)) throw new Error('These tasks are already downloading.');
  // Starts clean so tasks dropped from the latest version do not linger.
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  const name = dataset.split('@')[0];
  return runner.execCli(['download', name, '--export', '-o', dir], dir);
}
