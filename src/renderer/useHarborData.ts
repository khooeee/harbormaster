import { useCallback, useEffect, useState } from 'react';
import type { DatasetSummary } from '../shared/dataset';
import type { JobSummary } from '../shared/jobSummary';
import type { RunState } from '../shared/runState';
import type { AppSettings } from '../shared/settings';
import type { AppPaths } from '../shared/appPaths';

/** Settings, datasets, saved jobs, and live runs, kept in sync with the main process. */
export function useHarborData() {
  const [settings, setSettings] = useState<AppSettings>(() => ({
    jobDirs: [],
    remoteMachines: [],
    theme: document.documentElement.dataset.theme === 'light' ? 'light' : 'dark',
  }));
  const [datasets, setDatasets] = useState<DatasetSummary[]>([]);
  const [jobs, setJobs] = useState<JobSummary[]>([]);
  const [runs, setRuns] = useState<RunState[]>([]);
  const [paths, setPaths] = useState<AppPaths | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(async () => {
    const [nextSettings, nextDatasets, nextJobs, nextRuns, nextPaths] = await Promise.all([
      window.harbor.getSettings(),
      window.harbor.listDatasets(),
      window.harbor.listJobs(),
      window.harbor.listRuns(),
      window.harbor.getPaths(),
    ]);
    setSettings(nextSettings);
    setDatasets(nextDatasets);
    setJobs(nextJobs);
    setRuns(nextRuns);
    setPaths(nextPaths);
    setLoaded(true);
    setRefreshKey((key) => key + 1);
    return { datasets: nextDatasets, jobs: nextJobs };
  }, []);

  useEffect(() => {
    void refresh();
    const offChunk = window.harbor.onRunChunk(({ id, chunk }) => {
      setRuns((current) => current.map((run) => (run.id === id ? { ...run, log: (run.log + chunk).slice(-200_000) } : run)));
    });
    const offState = window.harbor.onRunState((state) => {
      setRuns((current) => {
        const index = current.findIndex((run) => run.id === state.id);
        if (index === -1) return [state, ...current];
        const next = [...current];
        next[index] = state;
        return next;
      });
    });
    const offJobs = window.harbor.onJobsChanged(() => void refresh());
    return () => {
      offChunk();
      offState();
      offJobs();
    };
  }, [refresh]);

  const anyRunActive = runs.some((run) => run.status === 'running');
  useEffect(() => {
    if (!anyRunActive) return;
    const timer = window.setInterval(() => void refresh(), 3_000);
    return () => window.clearInterval(timer);
  }, [anyRunActive, refresh]);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
  }, [settings.theme]);

  const toggleTheme = useCallback(async () => {
    setSettings(await window.harbor.updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' }));
  }, [settings.theme]);

  const saveMachines = async (remoteMachines: string[]) => {
    setSettings(await window.harbor.updateSettings({ remoteMachines }));
  };

  return { settings, saveMachines, datasets, jobs, runs, paths, loaded, refreshKey, refresh, toggleTheme };
}
