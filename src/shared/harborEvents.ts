import type { RunState } from './runState';

export interface HarborEvents {
  'run:chunk': { id: string; chunk: string };
  'run:state': RunState;
  'jobs:changed': Record<string, never>;
  'training:changed': Record<string, never>;
}
