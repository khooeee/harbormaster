import { useMemo, useState } from 'react';
import { datasetKey } from '../shared/datasetKey';
import { groupByDataset } from '../shared/groupByDataset';
import type { JobSummary } from '../shared/jobSummary';
import { runLabel } from '../shared/runLabel';
import type { RunPreset } from '../shared/runPreset';
import type { RunRequest } from '../shared/runRequest';
import { DatasetPage } from './features/dataset/DatasetPage';
import { NewDatasetPage } from './features/dataset/NewDatasetPage';
import { JobDetailView } from './features/job/JobDetailView';
import { RunPanel } from './features/run/RunPanel';
import { DatasetSidebar } from './features/sidebar/DatasetSidebar';
import { RunsColumn } from './features/sidebar/RunsColumn';
import { TrainingList } from './features/sidebar/TrainingList';
import { NewTrainingPage } from './features/training/NewTrainingPage';
import { TrainingPage } from './features/training/TrainingPage';
import { PanelResizer } from './PanelResizer';
import { RUNS_DEFAULT_WIDTH } from '../shared/runsWidth';
import { SIDEBAR_DEFAULT_WIDTH } from '../shared/sidebarWidth';
import { useHarborData } from './useHarborData';
import { useJobDetail } from './useJobDetail';
import { useRunsWidth } from './useRunsWidth';
import { useSidebarWidth } from './useSidebarWidth';
import { useTrainings } from './useTrainings';
import type { DatasetTab, View } from './view';

export function App() {
  const { settings, datasets, jobs, runs, paths, loaded, refreshKey, refresh, toggleTheme } = useHarborData();
  const groups = useMemo(() => groupByDataset(datasets, jobs, runs), [datasets, jobs, runs]);
  const { trainings, served, changes } = useTrainings();
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [sidebarWidth, setSidebarWidth] = useSidebarWidth();
  const [runsWidth, setRunsWidth] = useRunsWidth();
  const [chosenView, setView] = useState<View | null>(null);
  const view: View | null = chosenView ?? (groups[0] ? { kind: 'dataset', key: groups[0].key, tab: 'runs' } : null);

  const { detail, error: detailError } = useJobDetail(view?.kind === 'job' ? view.path : null, refreshKey);
  const group = view?.kind === 'job'
    ? groups.find((candidate) => candidate.jobs.some((job) => job.path === view.path))
    : view?.kind === 'dataset' || view?.kind === 'new-run'
      ? groups.find((candidate) => candidate.key === view.key)
      : undefined;

  const runsGroup = groups.find((candidate) => candidate.key === selectedKey) ?? group ?? groups[0] ?? null;

  const showDataset = (key: string, tab: DatasetTab = 'runs') => {
    setSelectedKey(key);
    setView({ kind: 'dataset', key, tab });
  };
  const openDataset = showDataset;
  const openJob = (path: string) => {
    const owner = groups.find((candidate) => candidate.jobs.some((job) => job.path === path));
    if (owner) setSelectedKey(owner.key);
    setView({ kind: 'job', path });
  };
  const openNewRun = (key: string | null, preset?: RunPreset) => {
    if (key) setSelectedKey(key);
    setView({ kind: 'new-run', key, preset });
  };
  const openTraining = (id: string) => setView({ kind: 'training', id });

  const startRun = async (request: RunRequest) => {
    const run = await window.harbor.startRun(request);
    const next = await refresh();
    openDataset(datasetKey(run.source, request.jobsDir, next.datasets));
  };
  const resumeJob = async (jobPath: string) => {
    await window.harbor.resumeJob(jobPath);
    await refresh();
  };
  const stopRun = (id: string) => window.harbor.stopRun(id);

  const deleteJobs = (jobPaths: string[], label: string) => {
    void (async () => {
      await window.harbor.deleteJobs(jobPaths, label);
      await refresh();
      if (view?.kind === 'job' && jobPaths.includes(view.path)) setView(null);
    })().catch(() => {});
  };
  const deleteJob = (job: JobSummary) => deleteJobs([job.path], runLabel(job));
  const deleteDataset = (dir: string, label: string) => {
    void (async () => {
      await window.harbor.deleteDataset(dir, label);
      await refresh();
      if (group?.dataset?.path === dir) setView(null);
    })().catch(() => {});
  };

  const renderMain = () => {
    if (view?.kind === 'new-dataset') {
      return <NewDatasetPage onCreated={refresh} onOpen={(key) => openDataset(key, 'tasks')} onClose={() => setView(null)} />;
    }
    if (view?.kind === 'new-run') {
      return (
        <RunPanel
          key={`${view.key}\n${view.preset?.model}`}
          group={group ?? null}
          preset={view.preset}
          onStart={startRun}
        />
      );
    }
    if (view?.kind === 'new-training') {
      return <NewTrainingPage groups={groups} trainings={trainings} onStarted={openTraining} />;
    }
    if (view?.kind === 'training') {
      return (
        <TrainingPage
          key={view.id}
          id={view.id}
          changes={changes}
          groups={groups}
          served={served}
          onTest={openNewRun}
          onOpenJob={openJob}
        />
      );
    }
    if (view?.kind === 'job') {
      if (detailError) return <div className="empty"><p>{detailError}</p></div>;
      if (!detail) return null;
      return (
        <JobDetailView
          key={detail.path}
          detail={detail}
          datasetName={group?.name ?? null}
          runs={runs}
          onOpenDataset={() => group && openDataset(group.key)}
          onResume={resumeJob}
          onStopRun={stopRun}
        />
      );
    }
    if (view && group) {
      return (
        <DatasetPage
          key={group.key}
          group={group}
          runs={runs}
          tab={view.tab}
          onSelectTab={(tab) => setView({ ...view, tab })}
          onOpenJob={openJob}
          onChanged={refresh}
          onStop={stopRun}
          onDeleteJob={deleteJob}
        />
      );
    }
    if (!loaded) return null;
    return <div className="empty"><p>{view ? 'This dataset is no longer on disk.' : 'Use + to create a dataset or run one from the registry.'}</p></div>;
  };

  return (
    <div className="app" style={{ gridTemplateColumns: `${sidebarWidth}px 7px ${runsWidth}px 7px 1fr` }}>
      <DatasetSidebar
        groups={groups}
        loaded={loaded}
        settings={settings}
        datasetsRoot={paths?.datasetsRoot ?? null}
        selectedKey={runsGroup?.key ?? null}
        onOpenDataset={showDataset}
        onNewRun={(key) => openNewRun(key)}
        onNewDataset={() => setView({ kind: 'new-dataset' })}
        onOpenSettings={() => void window.harbor.openSettings()}
        onToggleTheme={toggleTheme}
        onDeleteJobs={deleteJobs}
        onDeleteDataset={deleteDataset}
      >
        <TrainingList
          trainings={trainings}
          selectedId={view?.kind === 'training' ? view.id : null}
          onOpen={openTraining}
          onNew={() => setView({ kind: 'new-training' })}
          onDelete={(id) => void window.training.remove(id)}
        />
      </DatasetSidebar>
      <PanelResizer plain width={sidebarWidth} onResize={setSidebarWidth} defaultWidth={SIDEBAR_DEFAULT_WIDTH} />
      <RunsColumn
        group={runsGroup}
        loaded={loaded}
        selectedJobPath={view?.kind === 'job' ? view.path : null}
        onOpenJob={openJob}
        onDeleteJob={deleteJob}
        onNewRun={(key) => openNewRun(key)}
      />
      <PanelResizer plain width={runsWidth} onResize={setRunsWidth} defaultWidth={RUNS_DEFAULT_WIDTH} />
      <main className="main">{renderMain()}</main>
    </div>
  );
}
