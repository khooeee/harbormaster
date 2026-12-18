import { useMemo, useState } from 'react';
import type { ChatTarget } from '../shared/chat';
import { datasetKey } from '../shared/datasetKey';
import { groupByDataset } from '../shared/groupByDataset';
import type { JobSummary } from '../shared/jobSummary';
import { runLabel } from '../shared/runLabel';
import type { RunPreset } from '../shared/runPreset';
import type { RunRequest } from '../shared/runRequest';
import { ChatPage } from './features/chat/ChatPage';
import { DatasetPage } from './features/dataset/DatasetPage';
import { NewDatasetPage } from './features/dataset/NewDatasetPage';
import { HistoryBar } from './features/history/HistoryBar';
import { useViewHistory } from './features/history/useViewHistory';
import { JobDetailView } from './features/job/JobDetailView';
import { RunPanel } from './features/run/RunPanel';
import { DatasetSidebar } from './features/sidebar/DatasetSidebar';
import { TrainingList } from './features/sidebar/TrainingList';
import { TaskPage } from './features/task/TaskPage';
import { NewTrainingPage } from './features/training/NewTrainingPage';
import { RemoteMachines } from './features/training/RemoteMachines';
import { TrainingPage } from './features/training/TrainingPage';
import { PanelResizer } from './PanelResizer';
import { SIDEBAR_DEFAULT_WIDTH } from '../shared/sidebarWidth';
import { useHarborData } from './useHarborData';
import { useJobDetail } from './useJobDetail';
import { useSidebarWidth } from './useSidebarWidth';
import { useTrainings } from './useTrainings';
import type { DatasetTab } from './view';

export function App() {
  const [machinesOpen, setMachinesOpen] = useState(false);
  const openMachines = () => setMachinesOpen(true);
  const { settings, saveMachines, datasets, jobs, runs, paths, loaded, refreshKey, refresh, toggleTheme } = useHarborData();
  const groups = useMemo(() => groupByDataset(datasets, jobs, runs), [datasets, jobs, runs]);
  const { trainings, served, changes } = useTrainings();
  const [sidebarWidth, setSidebarWidth] = useSidebarWidth();
  const { view, canGoBack, canGoForward, back, forward, visit, replace, forget } = useViewHistory(
    groups[0] ? { kind: 'dataset', key: groups[0].key, tab: 'runs' } : null,
  );

  const { detail, error: detailError } = useJobDetail(view?.kind === 'job' ? view.path : null, refreshKey);
  const group = view?.kind === 'job'
    ? groups.find((candidate) => candidate.jobs.some((job) => job.path === view.path))
    : view?.kind === 'dataset' || view?.kind === 'new-run' || view?.kind === 'task'
      ? groups.find((candidate) => candidate.key === view.key)
      : undefined;

  const openDataset = (key: string, tab: DatasetTab = 'runs') => visit({ kind: 'dataset', key, tab });
  const openJob = (path: string) => visit({ kind: 'job', path });
  const openTask = (key: string, path: string) => visit({ kind: 'task', key, path });
  const openNewRun = (key: string | null, preset?: RunPreset) => visit({ kind: 'new-run', key, preset });
  const openTraining = (id: string) => visit({ kind: 'training', id });
  const openChat = (target: ChatTarget) => visit({ kind: 'chat', target });
  const deleteTraining = async (id: string) => {
    if (await window.training.remove(id)) {
      forget((page) => (page.kind === 'training' && page.id === id) || (page.kind === 'chat' && page.target.trainingId === id));
    }
  };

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
      const { jobs: kept } = await refresh();
      forget((page) => page.kind === 'job' && jobPaths.includes(page.path) && !kept.some((job) => job.path === page.path));
    })().catch(() => {});
  };
  const deleteJob = (job: JobSummary) => deleteJobs([job.path], runLabel(job));
  const deleteDataset = (dir: string, label: string) => {
    void (async () => {
      await window.harbor.deleteDataset(dir, label);
      const { datasets: keptDatasets, jobs: keptJobs } = await refresh();
      if (keptDatasets.some((dataset) => dataset.path === dir)) return;
      const deletedKey = groups.find((candidate) => candidate.dataset?.path === dir)?.key;
      forget((page) => {
        if (page.kind === 'job') return !keptJobs.some((job) => job.path === page.path);
        return (page.kind === 'dataset' || page.kind === 'new-run' || page.kind === 'task') && page.key === deletedKey;
      });
    })().catch(() => {});
  };

  const renderMain = () => {
    if (view?.kind === 'new-dataset') {
      return <NewDatasetPage onCreated={refresh} onOpen={(key) => openDataset(key, 'tasks')} onClose={back} />;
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
      return <NewTrainingPage hosts={settings.remoteMachines} onMachines={openMachines} groups={groups} trainings={trainings} onStarted={openTraining} />;
    }
    if (view?.kind === 'chat') {
      return (
        <ChatPage
          key={view.target.id}
          target={view.target}
          served={served}
          onOpenTraining={openTraining}
          onNew={() => openChat({ ...view.target, id: crypto.randomUUID() })}
        />
      );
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
          onOpenChat={openChat}
          onChatDeleted={(id) => forget((page) => page.kind === 'chat' && page.target.id === id)}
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
    if (view?.kind === 'task') {
      return (
        <TaskPage
          key={view.path}
          path={view.path}
          datasetName={group?.name ?? null}
          onOpenDataset={() => openDataset(view.key, 'tasks')}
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
          onSelectTab={(tab) => replace({ ...view, tab })}
          onNewRun={() => openNewRun(group.key)}
          onOpenJob={openJob}
          onOpenTask={(path) => openTask(group.key, path)}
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
    <div className="app" style={{ gridTemplateColumns: `${sidebarWidth}px 1px 1fr` }}>
      <DatasetSidebar
        groups={groups}
        loaded={loaded}
        settings={settings}
        datasetsRoot={paths?.datasetsRoot ?? null}
        selectedKey={group?.key ?? null}
        onOpenDataset={openDataset}
        onRunFromRegistry={() => openNewRun(null)}
        onNewDataset={() => visit({ kind: 'new-dataset' })}
        onMachines={openMachines}
        onOpenSettings={() => void window.harbor.openSettings()}
        onToggleTheme={toggleTheme}
        onDeleteJobs={deleteJobs}
        onDeleteDataset={deleteDataset}
      >
        <TrainingList
          trainings={trainings}
          selectedId={view?.kind === 'chat' ? view.target.trainingId : view?.kind === 'training' ? view.id : null}
          onOpen={openTraining}
          onNew={() => visit({ kind: 'new-training' })}
          onDelete={(id) => void deleteTraining(id)}
        />
      </DatasetSidebar>
      <PanelResizer width={sidebarWidth} onResize={setSidebarWidth} defaultWidth={SIDEBAR_DEFAULT_WIDTH} />
      <main className="main">
        <HistoryBar canGoBack={canGoBack} canGoForward={canGoForward} onBack={back} onForward={forward} />
        <div className="main-page">{renderMain()}</div>
      </main>
      {machinesOpen && <RemoteMachines hosts={settings.remoteMachines} onSave={saveMachines} onClose={() => setMachinesOpen(false)} />}
    </div>
  );
}
