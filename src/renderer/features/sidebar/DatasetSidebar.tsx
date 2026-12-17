import type { ReactNode } from 'react';
import type { DatasetGroup } from '../../../shared/datasetGroup';
import type { AppSettings } from '../../../shared/settings';
import { DatasetListItem } from './DatasetListItem';
import { HeaderMenu } from './HeaderMenu';

export function DatasetSidebar({
  groups,
  loaded,
  settings,
  selectedKey,
  datasetsRoot,
  onOpenDataset,
  onRunFromRegistry,
  onNewDataset,
  onOpenSettings,
  onMachines,
  onToggleTheme,
  onDeleteJobs,
  onDeleteDataset,
  children,
}: {
  groups: DatasetGroup[];
  loaded: boolean;
  settings: AppSettings;
  selectedKey: string | null;
  datasetsRoot: string | null;
  onOpenDataset: (key: string) => void;
  onRunFromRegistry: () => void;
  onNewDataset: () => void;
  onMachines: () => void;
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
              { label: 'Run from registry', onSelect: onRunFromRegistry },
            ]}
          />
          <HeaderMenu
            label="More actions"
            icon="⋯"
            items={[
              { label: settings.theme === 'dark' ? 'Light theme' : 'Dark theme', onSelect: onToggleTheme },
              { label: 'Remote machines…', onSelect: onMachines },
              { label: 'Open settings.json', onSelect: onOpenSettings },
            ]}
          />
        </div>
        {settings.jobDirs.length > 0 && <p className="muted">{settings.jobDirs.length} extra jobs folder{settings.jobDirs.length === 1 ? '' : 's'}</p>}
      </div>
      <ul className="dataset-tree">
        {loaded && groups.length === 0 && <li className="muted">No datasets yet.</li>}
        {groups.map((group) => (
          <DatasetListItem
            key={group.key}
            group={group}
            selected={selectedKey === group.key}
            datasetsRoot={datasetsRoot}
            onOpen={() => onOpenDataset(group.key)}
            onDeleteJobs={onDeleteJobs}
            onDeleteDataset={onDeleteDataset}
          />
        ))}
      </ul>
      {children}
    </aside>
  );
}
