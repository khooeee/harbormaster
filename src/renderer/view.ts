export type DatasetTab = 'runs' | 'tasks';

/** What the main pane shows. */
export type View =
  | { kind: 'dataset'; key: string; tab: DatasetTab }
  | { kind: 'job'; path: string }
  /** A null key runs something that is not in the sidebar yet. */
  | { kind: 'new-run'; key: string | null }
  | { kind: 'new-dataset' };
