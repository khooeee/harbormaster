import type { JobSummary } from '../../../shared/jobSummary';
import type { TestResult } from '../../../shared/testResults';

function Score({ job, onOpenJob }: { job: JobSummary | null; onOpenJob: (path: string) => void }) {
  if (!job) return <span className="muted">Not tested</span>;
  return (
    <button className="link" title="Open this run" onClick={() => onOpenJob(job.path)}>
      {job.passed} / {job.graded} ({Math.round((job.passed / job.graded) * 100)}%)
    </button>
  );
}

/** Pass rates of the original and trained models, side by side. */
export function TestResults({ results, onOpenJob }: { results: TestResult[]; onOpenJob: (path: string) => void }) {
  if (results.length === 0) return <p className="muted">No finished tests yet. Test both models on the same dataset to compare them.</p>;
  return (
    <section className="task-table test-results">
      <table>
        <thead><tr><th>Dataset</th><th>Original passed</th><th>Trained passed</th><th /></tr></thead>
        <tbody>
          {results.map(({ key, dataset, original, trained }) => (
            <tr key={key}>
              <td>{dataset}</td>
              <td><Score job={original} onOpenJob={onOpenJob} /></td>
              <td><Score job={trained} onOpenJob={onOpenJob} /></td>
              <td className="muted">
                {original && trained && original.graded !== trained.graded ? 'Different number of attempts, so not a fair comparison' : ''}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
