import type { DatasetGroup } from '../../../shared/datasetGroup';
import { datasetOrigin } from '../../../shared/datasetOrigin';
import { formatDateTime } from '../../../shared/formatDateTime';
import type { JobSummary } from '../../../shared/jobSummary';
import { runLabel } from '../../../shared/runLabel';
import { RunStatusCard } from '../run/RunStatusCard';
import { useDatasetVersions } from '../run/useDatasetVersions';
import { RunVersionCell } from './RunVersionCell';

/** The Harbor Hub name (`org/name`) of a registry dataset, or null. */
function hubName(group: DatasetGroup): string | null {
  const { origin, source } = datasetOrigin(group);
  return origin === 'registry' && source?.name?.includes('/') ? source.name : null;
}

/** Compares every saved run of a dataset, with logs for runs started this session. */
export function DatasetRuns({
  group,
  onNewRun,
  onOpenJob,
  onStop,
  onDeleteJob,
}: {
  group: DatasetGroup;
  onNewRun: () => void;
  onOpenJob: (path: string) => void;
  onStop: (id: string) => Promise<void>;
  onDeleteJob: (job: JobSummary) => void;
}) {
  const { jobs, runs } = group;
  const { versions } = useDatasetVersions(hubName(group));
  return (
    <>
      <div className="form-actions">
        <button className="primary" onClick={onNewRun}>New run</button>
      </div>
      {jobs.length > 0 ? (
        <section className="task-table">
          <table>
            <thead>
              <tr><th>Model</th><th>Agent</th><th>Version</th><th>Tasks</th><th>Score</th><th>Pass rate</th><th>Status</th><th>Cost</th><th>Started</th><th></th></tr>
            </thead>
            <tbody>
              {jobs.map((job) => (
                <tr
                  key={job.path}
                  onClick={() => onOpenJob(job.path)}
                >
                  <td title={job.model ?? undefined}>{job.model ? runLabel(job) : '—'}</td>
                  <td>{job.agent ?? '—'}</td>
                  <RunVersionCell source={job.source} versions={versions} />
                  <td>{job.tasks ?? '—'}</td>
                  <td>{job.score}</td>
                  <td>{job.graded > 0 ? `${Math.round((job.passed / job.graded) * 100)}%` : '—'}</td>
                  <td><span className={`badge status-${job.status}`}>{job.status}</span></td>
                  <td>{job.costUsd != null ? `$${job.costUsd.toFixed(2)}` : '—'}</td>
                  <td>{formatDateTime(job.startedAt)}</td>
                  <td className="row-actions">
                    {job.status !== 'running' && (
                      <button className="link" onClick={(event) => { event.stopPropagation(); onDeleteJob(job); }}>Delete</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : (
        <p className="muted">No saved runs yet.</p>
      )}
      {runs.length > 0 && (
        <section className="recent-runs">
          <h3>Started this session</h3>
          {runs.slice(0, 5).map((run) => <RunStatusCard key={run.id} run={run} onStop={onStop} />)}
        </section>
      )}
    </>
  );
}
