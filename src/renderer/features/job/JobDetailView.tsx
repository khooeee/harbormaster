import { useState } from 'react';
import type { JobDetail } from '../../../shared/jobDetail';
import type { RunState } from '../../../shared/runState';
import { TaskTable } from './TaskTable';
import { TrialInspector } from './TrialInspector';
import { JobHeader } from './JobHeader';
import { InvocationDetails } from './InvocationDetails';
import { PanelResizer } from '../../PanelResizer';
import { useInspectorWidth } from '../../useInspectorWidth';
import { INSPECTOR_DEFAULT_WIDTH } from '../../../shared/inspectorWidth';

export function JobDetailView({
  detail,
  datasetName,
  runs,
  onOpenDataset,
  onResume,
  onStopRun,
}: {
  detail: JobDetail;
  datasetName: string | null;
  runs: RunState[];
  onOpenDataset: () => void;
  onResume: (jobPath: string) => void;
  onStopRun: (id: string) => void;
}) {
  const [selectedTrialPath, setSelectedTrialPath] = useState<string | null>(null);
  const [inspectorWidth, setInspectorWidth] = useInspectorWidth();
  const activeRun = runs.find((run) => run.status === 'running' && run.jobPath === detail.path) ?? null;

  return (
    <div className="job-detail">
      <JobHeader
        detail={detail}
        datasetName={datasetName}
        activeRun={activeRun}
        onOpenDataset={onOpenDataset}
        onResume={onResume}
        onStopRun={onStopRun}
      />
      {detail.invocation.length > 0 && <InvocationDetails command={detail.invocation} />}
      <div
        className={`job-body ${selectedTrialPath ? 'with-inspector' : ''}`}
        style={selectedTrialPath ? { gridTemplateColumns: `minmax(0, 1fr) 7px ${inspectorWidth}px` } : undefined}
      >
        <TaskTable trials={detail.trials} selectedPath={selectedTrialPath} onSelect={setSelectedTrialPath} />
        {selectedTrialPath && (
          <>
            <PanelResizer width={inspectorWidth} onResize={setInspectorWidth} defaultWidth={INSPECTOR_DEFAULT_WIDTH} invert />
            <TrialInspector trialPath={selectedTrialPath} onClose={() => setSelectedTrialPath(null)} />
          </>
        )}
      </div>
    </div>
  );
}
