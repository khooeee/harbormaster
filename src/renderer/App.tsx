import { useCallback, useEffect, useState } from 'react';
import type { JobDetail } from '../shared/jobDetail';
import type { JobSummary } from '../shared/jobSummary';
import type { AppSettings } from '../shared/settings';
import type { RunRequest } from '../shared/runRequest';
import type { RunState } from '../shared/runState';
import { BenchmarkPanel } from './features/benchmark/BenchmarkPanel';
import { JobDetailView } from './features/job/JobDetailView';
import { JobSidebar } from './features/jobs/JobSidebar';
import { SidebarResizer } from './features/jobs/SidebarResizer';
import { RunPanel } from './features/run/RunPanel';
import { useSidebarWidth } from './useSidebarWidth';

export function App() {
  const [jobs, setJobs] = useState<JobSummary[]>([]);
  const [runs, setRuns] = useState<RunState[]>([]);
  const [settings, setSettings] = useState<AppSettings>({ jobDirs: [], theme: 'dark' });
  const [selectedJobPath, setSelectedJobPath] = useState<string | null>(null);
  const [showRun, setShowRun] = useState(false);
  const [showBenchmark, setShowBenchmark] = useState(false);
  const [detail, setDetail] = useState<JobDetail | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [sidebarWidth, setSidebarWidth] = useSidebarWidth();

  const refresh = useCallback(async () => {
    const [nextSettings, nextJobs, nextRuns] = await Promise.all([
      window.harbor.getSettings(),
      window.harbor.listJobs(),
      window.harbor.listRuns(),
    ]);
    setSettings(nextSettings);
    setJobs(nextJobs);
    setRuns(nextRuns);
    setRefreshKey((key) => key + 1);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
  }, [settings.theme]);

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

  useEffect(() => {
    if (runs.some((run) => run.status === 'running')) {
      const timer = window.setInterval(() => void refresh(), 3_000);
      return () => window.clearInterval(timer);
    }
  }, [runs, refresh]);

  const panelOpen = showRun || showBenchmark;

  useEffect(() => {
    if (panelOpen && selectedJobPath == null && jobs[0]) setSelectedJobPath(jobs[0].path);
  }, [jobs, selectedJobPath, panelOpen]);

  useEffect(() => {
    if (panelOpen || !selectedJobPath) {
      setDetail(null);
      setDetailError(null);
      return;
    }
    let cancelled = false;
    setDetailError(null);
    window.harbor.getJob(selectedJobPath)
      .then((next) => {
        if (!cancelled) setDetail(next);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setDetail(null);
          setDetailError(error instanceof Error ? error.message : String(error));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [selectedJobPath, panelOpen, refreshKey]);

  const selectJob = useCallback((path: string) => {
    setSelectedJobPath(path);
    setShowRun(false);
    setShowBenchmark(false);
  }, []);

  const openRun = useCallback(() => {
    setShowBenchmark(false);
    setShowRun(true);
  }, []);
  const closeRun = useCallback(() => {
    setShowRun(false);
    if (selectedJobPath == null && jobs[0]) setSelectedJobPath(jobs[0].path);
  }, [jobs, selectedJobPath]);

  const openBenchmark = useCallback(() => {
    setShowRun(false);
    setShowBenchmark(true);
  }, []);
  const closeBenchmark = useCallback(() => {
    setShowBenchmark(false);
    if (selectedJobPath == null && jobs[0]) setSelectedJobPath(jobs[0].path);
  }, [jobs, selectedJobPath]);

  const startRun = useCallback(async (request: RunRequest) => {
    await window.harbor.startRun(request);
    await refresh();
    setShowRun(false);
    setShowBenchmark(false);
  }, [refresh]);

  const resumeJob = useCallback(async (jobPath: string) => {
    await window.harbor.resumeJob(jobPath);
    await refresh();
  }, [refresh]);

  const stopRun = useCallback(async (id: string) => {
    await window.harbor.stopRun(id);
  }, []);

  const toggleTheme = useCallback(async () => {
    setSettings(await window.harbor.updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' }));
  }, [settings.theme]);

  const openSettings = useCallback(() => {
    void window.harbor.openSettings();
  }, []);

  return (
    <div className="app" style={{ gridTemplateColumns: `${sidebarWidth}px 7px 1fr` }}>
      <JobSidebar
        jobs={jobs}
        runs={runs}
        settings={settings}
        selectedJobPath={selectedJobPath}
        panelOpen={panelOpen}
        onSelectJob={selectJob}
        onNewRun={openRun}
        onNewBenchmark={openBenchmark}
        onOpenSettings={openSettings}
        onToggleTheme={toggleTheme}
      />
      <SidebarResizer width={sidebarWidth} onResize={setSidebarWidth} />
      <main className="main">
        {showRun ? (
          <RunPanel runs={runs} settings={settings} onStart={startRun} onStop={stopRun} onClose={closeRun} />
        ) : showBenchmark ? (
          <BenchmarkPanel runs={runs} onClose={closeBenchmark} onStop={stopRun} />
        ) : detailError ? (
          <div className="empty"><p>{detailError}</p></div>
        ) : detail ? (
          <JobDetailView key={detail.path} detail={detail} runs={runs} onResume={resumeJob} onStopRun={stopRun} onRefresh={refresh} />
        ) : (
          <div className="empty"><p>Select a job or start a new run.</p></div>
        )}
      </main>
    </div>
  );
}
