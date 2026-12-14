import { useState } from 'react';
import type { JobDetail } from '../../../shared/jobDetail';
import type { RunState } from '../../../shared/runState';
import { TaskTable } from './TaskTable';
import { TrialInspector } from './TrialInspector';
import { JobHeader } from './JobHeader';

export function JobDetailView({
  detail,
  runs,
  onResume,
  onStopRun,
  onRefresh,
}: {
  detail: JobDetail;
  runs: RunState[];
  onResume: (jobPath: string) => void;
  onStopRun: (id: string) => void;
  onRefresh: () => void;
}) {
  const [selectedTrialPath, setSelectedTrialPath] = useState<string | null>(null);
  const activeRun = runs.find((run) => run.status === 'running' && (run.jobPath === detail.path || run.jobsDir === detail.jobsDir)) ?? null;

  return (
    <div className="job-detail">
      <JobHeader detail={detail} activeRun={activeRun} onRefresh={onRefresh} onResume={onResume} onStopRun={onStopRun} />
      <div className={`job-body ${selectedTrialPath ? 'with-inspector' : ''}`}>
        <TaskTable trials={detail.trials} selectedPath={selectedTrialPath} onSelect={setSelectedTrialPath} />
        {selectedTrialPath && <TrialInspector trialPath={selectedTrialPath} onClose={() => setSelectedTrialPath(null)} />}
      </div>
      {detail.invocation.length > 0 && (
        <details className="invocation">
          <summary>Command</summary>
          <pre>{detail.invocation.join(' ')}</pre>
        </details>
      )}
    </div>
  );
}
