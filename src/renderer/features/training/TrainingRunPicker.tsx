import type { DatasetGroup } from '../../../shared/datasetGroup';
import { formatDateTime } from '../../../shared/formatDateTime';
import { runLabel } from '../../../shared/runLabel';
import type { TrainingRun } from '../../../shared/trainingRun';

function notes(run: TrainingRun): string {
  if (run.problem) return run.problem;
  return [
    run.skippedAttempts > 0 ? `${run.skippedAttempts} attempts can’t be used` : '',
    run.tooLong > 0 ? `${run.tooLong} examples too long` : '',
  ].filter(Boolean).join(' · ');
}

/** Saved runs to learn from. Runs with nothing to use are listed last, with the reason. */
export function TrainingRunPicker({
  groups,
  runs,
  selected,
  onToggle,
}: {
  groups: DatasetGroup[];
  runs: Map<string, TrainingRun>;
  selected: Set<string>;
  onToggle: (jobPath: string) => void;
}) {
  const rows = groups
    .flatMap((group) => group.jobs.map((job) => ({ group, job, run: runs.get(job.path) })))
    .sort((a, b) => Number(a.run?.problem !== null) - Number(b.run?.problem !== null));
  if (rows.length === 0) return <p className="muted">No saved runs yet. Run a dataset with Terminus 2 first.</p>;
  return (
    <section className="task-table training-runs">
      <table>
        <thead>
          <tr><th /><th>Dataset</th><th>Model</th><th>Started</th><th>Passed</th><th>Examples</th><th>Notes</th></tr>
        </thead>
        <tbody>
          {rows.map(({ group, job, run }) => {
            const usable = run?.problem === null;
            return (
              <tr key={job.path} className={usable ? '' : 'pending'} onClick={() => usable && onToggle(job.path)}>
                <td>
                  <input
                    type="checkbox"
                    aria-label={`Use the ${runLabel(job)} run of ${group.name}`}
                    checked={usable && selected.has(job.path)}
                    disabled={!usable}
                    onClick={(event) => event.stopPropagation()}
                    onChange={() => onToggle(job.path)}
                  />
                </td>
                <td>{group.name}</td>
                <td title={job.model ?? undefined}>{runLabel(job)}</td>
                <td>{formatDateTime(job.startedAt)}</td>
                <td>{job.passed}</td>
                <td>{usable ? run.examples.toLocaleString() : '—'}</td>
                <td className="muted">{run ? notes(run) : job.status === 'running' ? 'Still running' : 'Reading…'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
