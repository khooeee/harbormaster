import type { AppSettings } from '../../../shared/settings';
import type { JobSummary } from '../../../shared/jobSummary';
import type { RunState } from '../../../shared/runState';
import { HeaderMenu } from './HeaderMenu';
import { JobListItem } from './JobListItem';

export function JobSidebar({
  jobs,
  runs,
  settings,
  selectedJobPath,
  showRun,
  onSelectJob,
  onNewRun,
  onAddJobsDir,
  onToggleTheme,
}: {
  jobs: JobSummary[];
  runs: RunState[];
  settings: AppSettings;
  selectedJobPath: string | null;
  showRun: boolean;
  onSelectJob: (path: string) => void;
  onNewRun: () => void;
  onAddJobsDir: () => void;
  onToggleTheme: () => void;
}) {
  const activeRuns = runs.filter((run) => run.status === 'running').length;
  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h1>Harbormaster</h1>
        <div className="sidebar-actions">
          <button className="primary" onClick={onNewRun}>New Run{activeRuns ? ` (${activeRuns})` : ''}</button>
          <HeaderMenu label={settings.theme === 'dark' ? 'Light theme' : 'Dark theme'} onSelect={onToggleTheme} />
        </div>
        <button onClick={onAddJobsDir}>Add jobs folder</button>
        {settings.jobDirs.length > 0 && <p className="muted">{settings.jobDirs.length} extra jobs folder{settings.jobDirs.length === 1 ? '' : 's'}</p>}
      </div>
      <div className="job-list">
        {jobs.length === 0 && <p className="muted">No Harbor jobs found.</p>}
        {jobs.map((job) => (
          <JobListItem key={job.path} job={job} selected={!showRun && job.path === selectedJobPath} onSelect={onSelectJob} />
        ))}
      </div>
    </aside>
  );
}
