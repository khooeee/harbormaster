import type { TrialStatus } from './trialStatus';

export interface TrialStatusInput {
  exceptionType?: string | null;
  reward?: number | null;
  finished?: boolean;
}

export function deriveTrialStatus(input: TrialStatusInput): TrialStatus {
  if (input.exceptionType) {
    if (input.exceptionType.includes('Timeout')) return 'timeout';
    if (input.exceptionType === 'CancelledError') return 'cancelled';
    return 'error';
  }
  if (input.reward != null) return input.reward >= 1 ? 'passed' : 'failed';
  if (input.finished) return 'error';
  return 'running';
}
