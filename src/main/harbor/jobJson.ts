export interface HarborAgentConfig {
  name?: string;
  model_name?: string;
}

export interface HarborDatasetConfig {
  name?: string;
  version?: string | null;
  ref?: string | null;
  path?: string | null;
}

export interface HarborTaskConfig {
  source?: string;
  path?: string;
}

export interface HarborJobConfig {
  job_name?: string;
  jobs_dir?: string;
  agents?: HarborAgentConfig[];
  datasets?: HarborDatasetConfig[];
  tasks?: HarborTaskConfig[];
}

export interface HarborEvalStats {
  n_trials?: number;
  metrics?: { mean?: number }[];
  reward_stats?: { reward?: Record<string, string[]> };
  exception_stats?: Record<string, string[]>;
}

export interface HarborJobStats {
  n_completed_trials?: number;
  n_errored_trials?: number;
  n_running_trials?: number;
  n_pending_trials?: number;
  n_cancelled_trials?: number;
  n_input_tokens?: number | null;
  n_output_tokens?: number | null;
  cost_usd?: number | null;
  evals?: Record<string, HarborEvalStats>;
}

export interface HarborJobResult {
  id?: string;
  started_at?: string;
  updated_at?: string;
  finished_at?: string | null;
  n_total_trials?: number;
  stats?: HarborJobStats;
}

export interface HarborLockTrial {
  task?: { name?: string };
}

export interface HarborLock {
  invocation?: unknown;
  trials?: HarborLockTrial[];
}

export interface HarborTrialResult {
  task_name?: string;
  trial_name?: string;
  source?: string;
  agent_result?: {
    n_input_tokens?: number | null;
    n_output_tokens?: number | null;
    metadata?: {
      n_episodes?: number;
      summarization_count?: number;
      /** The exact conversation, saved by runs that can train a model. */
      all_messages?: unknown;
    };
  };
  verifier_result?: {
    rewards?: Record<string, unknown>;
  } | null;
  exception_info?: {
    exception_type?: string;
    exception_message?: string;
    occurred_at?: string;
  } | null;
  started_at?: string;
  finished_at?: string | null;
}
