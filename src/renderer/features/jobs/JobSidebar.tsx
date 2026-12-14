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
  panelOpen,
  onSelectJob,
  onNewRun,
  onNewBenchmark,
  onOpenSettings,
  onToggleTheme,
}: {
  jobs: JobSummary[];
  runs: RunState[];
  settings: AppSettings;
  selectedJobPath: string | null;
  panelOpen: boolean;
  onSelectJob: (path: string) => void;
  onNewRun: () => void;
  onNewBenchmark: () => void;
  onOpenSettings: () => void;
  onToggleTheme: () => void;
}) {
  const activeRuns = runs.filter((run) => run.status === 'running').length;
  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-actions">
          <button className="primary" onClick={onNewBenchmark}>New Benchmark</button>
          <button className="primary" onClick={onNewRun}>New Run{activeRuns ? ` (${activeRuns})` : ''}</button>
          <HeaderMenu
            items={[
              { label: settings.theme === 'dark' ? 'Light theme' : 'Dark theme', onSelect: onToggleTheme },
              { label: 'Open settings.json', onSelect: onOpenSettings },
            ]}
          />
        </div>
        {settings.jobDirs.length > 0 && <p className="muted">{settings.jobDirs.length} extra jobs folder{settings.jobDirs.length === 1 ? '' : 's'}</p>}
      </div>
      <div className="job-list">
        {jobs.length === 0 && <p className="muted">No Harbor jobs found.</p>}
        {jobs.map((job) => (
          <JobListItem key={job.path} job={job} selected={!panelOpen && job.path === selectedJobPath} onSelect={onSelectJob} />
        ))}
      </div>
    </aside>
  );
}
