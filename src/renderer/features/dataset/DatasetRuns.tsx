import type { DatasetGroup } from '../../../shared/datasetGroup';
import { formatDateTime } from '../../../shared/formatDateTime';
import { runLabel } from '../../../shared/runLabel';
import { RunStatusCard } from '../run/RunStatusCard';

function shortVersion(version: string | null): string {
  if (!version) return '—';
  return version.startsWith('sha256:') ? version.slice(7, 15) : version;
}

/** Compares every saved run of a dataset, with logs for runs started this session. */
export function DatasetRuns({
  group,
  onOpenJob,
  onStop,
}: {
  group: DatasetGroup;
  onOpenJob: (path: string) => void;
  onStop: (id: string) => Promise<void>;
}) {
  const { jobs, runs } = group;
  return (
    <>
      {jobs.length > 0 ? (
        <section className="task-table">
          <table>
            <thead>
              <tr><th>Model</th><th>Agent</th><th>Version</th><th>Score</th><th>Pass rate</th><th>Status</th><th>Cost</th><th>Started</th></tr>
            </thead>
            <tbody>
              {jobs.map((job) => (
                <tr key={job.path} onClick={() => onOpenJob(job.path)}>
                  <td title={job.model ?? undefined}>{job.model ? runLabel(job) : '—'}</td>
                  <td>{job.agent ?? '—'}</td>
                  <td>{shortVersion(job.source.version)}</td>
                  <td>{job.score}</td>
                  <td>{job.graded > 0 ? `${Math.round((job.passed / job.graded) * 100)}%` : '—'}</td>
                  <td><span className={`badge status-${job.status}`}>{job.status}</span></td>
                  <td>{job.costUsd != null ? `$${job.costUsd.toFixed(2)}` : '—'}</td>
                  <td>{formatDateTime(job.startedAt)}</td>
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
