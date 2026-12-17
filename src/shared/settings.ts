export type Theme = 'dark' | 'light';

export interface AppSettings {
  jobDirs: string[];
  remoteMachines: string[];
  theme: Theme;
}
