import { useState } from 'react';
import type { JobDetail } from '../../../shared/jobDetail';
import type { RunState } from '../../../shared/runState';
import { TaskTable } from './TaskTable';
import { TrialInspector } from './TrialInspector';
import { JobHeader } from './JobHeader';
import { InvocationDetails } from './InvocationDetails';

export function JobDetailView({
  detail,
  datasetName,
  runs,
  onOpenDataset,
  onResume,
  onStopRun,
  onRefresh,
}: {
  detail: JobDetail;
  datasetName: string | null;
  runs: RunState[];
  onOpenDataset: () => void;
  onResume: (jobPath: string) => void;
  onStopRun: (id: string) => void;
  onRefresh: () => void;
}) {
  const [selectedTrialPath, setSelectedTrialPath] = useState<string | null>(null);
  const activeRun = runs.find((run) => run.status === 'running' && (run.jobPath === detail.path || run.jobsDir === detail.jobsDir)) ?? null;

  return (
    <div className="job-detail">
      <JobHeader
        detail={detail}
        datasetName={datasetName}
        activeRun={activeRun}
        onOpenDataset={onOpenDataset}
        onRefresh={onRefresh}
        onResume={onResume}
        onStopRun={onStopRun}
      />
      {detail.invocation.length > 0 && <InvocationDetails command={detail.invocation} />}
      <div className={`job-body ${selectedTrialPath ? 'with-inspector' : ''}`}>
        <TaskTable trials={detail.trials} selectedPath={selectedTrialPath} onSelect={setSelectedTrialPath} />
        {selectedTrialPath && <TrialInspector trialPath={selectedTrialPath} onClose={() => setSelectedTrialPath(null)} />}
      </div>
    </div>
  );
}
