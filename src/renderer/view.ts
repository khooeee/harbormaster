import type { ChatTarget } from '../shared/chat';
import type { RunPreset } from '../shared/runPreset';

export type DatasetTab = 'runs' | 'tasks';

/** What the main pane shows. */
export type View =
  | { kind: 'dataset'; key: string; tab: DatasetTab }
  | { kind: 'job'; path: string }
  /** `key` is the dataset the task belongs to, so the sidebar keeps it selected. */
  | { kind: 'task'; key: string; path: string }
  /** A null key runs something that is not in the sidebar yet. */
  | { kind: 'new-run'; key: string | null; preset?: RunPreset }
  | { kind: 'new-dataset' }
  | { kind: 'training'; id: string }
  | { kind: 'chat'; target: ChatTarget }
  | { kind: 'new-training' };
