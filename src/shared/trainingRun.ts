/** What a saved run offers for training. */
export interface TrainingRun {
  jobPath: string;
  /** Attempts that passed and can be used. */
  attempts: number;
  /** Attempts that passed but cannot be used. */
  skippedAttempts: number;
  examples: number;
  tooLong: number;
  /** Tasks the examples come from. */
  tasks: string[];
  /** Why nothing here can be used, or null. */
  problem: string | null;
}
