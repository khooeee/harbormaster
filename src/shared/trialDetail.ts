import type { TrialSummary } from './trialSummary';
import type { TrajectoryStep } from './trajectoryStep';

export interface TrialFiles {
  reward: string | null;
  testStdout: string | null;
  terminal: string | null;
  trialLog: string | null;
  exception: string | null;
  resultJson: string | null;
}

export interface TrialDetail extends TrialSummary {
  trajectory: TrajectoryStep[];
  files: TrialFiles;
}
