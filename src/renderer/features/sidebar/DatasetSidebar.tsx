import type { ReactNode } from 'react';
import type { DatasetGroup } from '../../../shared/datasetGroup';
import type { AppSettings } from '../../../shared/settings';
import type { View } from '../../view';
import { DatasetTreeItem } from './DatasetTreeItem';
import { HeaderMenu } from './HeaderMenu';

export function DatasetSidebar({
  groups,
  loaded,
  settings,
  view,
  datasetsRoot,
  isExpanded,
  onSetExpanded,
  onOpenDataset,
  onOpenJob,
  onNewRun,
  onNewDataset,
  onOpenSettings,
  onToggleTheme,
  onDeleteJobs,
  onDeleteDataset,
  children,
}: {
  groups: DatasetGroup[];
  loaded: boolean;
  settings: AppSettings;
  view: View | null;
  datasetsRoot: string | null;
  isExpanded: (key: string) => boolean;
  onSetExpanded: (key: string, expanded: boolean) => void;
  onOpenDataset: (key: string) => void;
  onOpenJob: (path: string) => void;
  onNewRun: (key: string | null) => void;
  onNewDataset: () => void;
  onOpenSettings: () => void;
  onToggleTheme: () => void;
  onDeleteJobs: (jobPaths: string[], label: string) => void;
  onDeleteDataset: (dir: string, label: string) => void;
  /** Shown under the datasets. */
  children?: ReactNode;
}) {
  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-title">
          <h1>Datasets</h1>
          <HeaderMenu
            label="Add dataset"
            icon="+"
            shortcutKey="n"
            items={[
              { label: 'Create local dataset', onSelect: onNewDataset },
              { label: 'Run from registry', onSelect: () => onNewRun(null) },
            ]}
          />
          <HeaderMenu
            label="More actions"
            icon="⋯"
            items={[
              { label: settings.theme === 'dark' ? 'Light theme' : 'Dark theme', onSelect: onToggleTheme },
              { label: 'Open settings.json', onSelect: onOpenSettings },
            ]}
          />
        </div>
        {settings.jobDirs.length > 0 && <p className="muted">{settings.jobDirs.length} extra jobs folder{settings.jobDirs.length === 1 ? '' : 's'}</p>}
      </div>
      <ul className="dataset-tree">
        {loaded && groups.length === 0 && <li className="muted">No datasets yet.</li>}
        {groups.map((group) => (
          <DatasetTreeItem
            key={group.key}
            group={group}
            expanded={isExpanded(group.key)}
            selected={view?.kind === 'dataset' && view.key === group.key}
            selectedJobPath={view?.kind === 'job' ? view.path : null}
            datasetsRoot={datasetsRoot}
            onSetExpanded={(expanded) => onSetExpanded(group.key, expanded)}
            onOpen={() => onOpenDataset(group.key)}
            onOpenJob={onOpenJob}
            onNewRun={() => onNewRun(group.key)}
            onDeleteJobs={onDeleteJobs}
            onDeleteDataset={onDeleteDataset}
          />
        ))}
      </ul>
      {children}
    </aside>
  );
}
