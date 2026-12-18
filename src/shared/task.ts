/** One table of a `task.toml`, with each value as display text. Keys before any table have an empty name. */
export interface TomlSection {
  name: string;
  entries: { key: string; value: string }[];
}

/** A task folder, as a row in a dataset's Tasks tab. */
export interface TaskSummary {
  name: string;
  path: string;
  difficulty: string | null;
  category: string | null;
}

/** A file in a task folder. `path` is relative to the folder. */
export interface TaskFile {
  path: string;
  size: number;
}

/** What the task page shows. */
export interface TaskDetail {
  name: string;
  path: string;
  instruction: string | null;
  config: TomlSection[];
  files: TaskFile[];
}

/** A task file's text, or why it is not shown. */
export type TaskFileText = { text: string } | { reason: string };

/** Tasks downloaded for a registry dataset. `tasks` is empty until the first download. */
export interface RegistryTasks {
  dir: string;
  tasks: TaskSummary[];
}
