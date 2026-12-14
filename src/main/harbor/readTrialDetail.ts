import path from 'node:path';
import type { TrialDetail } from '../../shared/trialDetail';
import { normalizeTrajectory } from '../../shared/normalizeTrajectory';
import { readJsonFile } from './jsonFile';
import { summarizeTrialDir } from './summarizeTrial';
import { readTailText } from './textFile';

export async function readTrialDetail(trialPath: string): Promise<TrialDetail> {
  const [summary, trajectory, reward, testStdout, terminal, trialLog, exception, resultJson] = await Promise.all([
    summarizeTrialDir(trialPath),
    readJsonFile<unknown>(path.join(trialPath, 'agent', 'trajectory.json')),
    readTailText(path.join(trialPath, 'verifier', 'reward.txt'), 20_000),
    readTailText(path.join(trialPath, 'verifier', 'test-stdout.txt'), 200_000),
    readTailText(path.join(trialPath, 'agent', 'terminus_2.pane'), 200_000),
    readTailText(path.join(trialPath, 'trial.log'), 200_000),
    readTailText(path.join(trialPath, 'exception.txt'), 100_000),
    readTailText(path.join(trialPath, 'result.json'), 200_000),
  ]);

  return {
    ...summary,
    trajectory: normalizeTrajectory(trajectory),
    files: {
      reward,
      testStdout,
      terminal,
      trialLog,
      exception,
      resultJson,
    },
  };
}
