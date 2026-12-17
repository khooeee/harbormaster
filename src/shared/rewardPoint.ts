/** One RLVR measurement. `pass` is the share of attempts that scored 1. */
export interface RewardPoint {
  step: number;
  reward: number;
  pass: number;
}

export interface HeldPassPoint {
  step: number;
  pass: number;
}
