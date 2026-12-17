import type { DatasetGroup } from '../../../shared/datasetGroup';
import { datasetTooltip } from '../../../shared/datasetTooltip';
import { isInside } from '../../../shared/isInside';
import { ContextMenu, type ContextMenuItem } from '../../ContextMenu';
import { useContextMenu } from '../../useContextMenu';
import { RunningSpinner } from './RunningSpinner';

export function DatasetListItem({
  group,
  selected,
  datasetsRoot,
  onOpen,
  onNewRun,
  onDeleteJobs,
  onDeleteDataset,
}: {
  group: DatasetGroup;
  selected: boolean;
  datasetsRoot: string | null;
  onOpen: () => void;
  onNewRun: () => void;
  onDeleteJobs: (jobPaths: string[], label: string) => void;
  onDeleteDataset: (dir: string, label: string) => void;
}) {
  const { menu, openMenu, closeMenu } = useContextMenu();
  const latestStatus = group.jobs[0]?.status;
  const canDeleteDataset =
    group.dataset != null && datasetsRoot != null && group.dataset.path !== datasetsRoot && isInside(group.dataset.path, datasetsRoot);

  const menuItems = (): ContextMenuItem[] => {
    const items: ContextMenuItem[] = [];
    if (canDeleteDataset) {
      items.push({ label: 'Delete dataset…', danger: true, onSelect: () => onDeleteDataset(group.dataset!.path, group.name) });
    }
    if (group.jobs.length > 0) {
      items.push({
        label: 'Delete all runs',
        danger: true,
        onSelect: () => onDeleteJobs(group.jobs.map((job) => job.path), group.name),
      });
    }
    return items;
  };

  return (
    <li>
      <div className={`tree-row ${selected ? 'selected' : ''}`} onContextMenu={(event) => openMenu(event, menuItems())}>
        {group.running ? (
          <RunningSpinner />
        ) : latestStatus ? (
          <span className={`dot status-${latestStatus}`} role="img" aria-label={latestStatus} />
        ) : (
          <span className="dot blank" aria-hidden="true" />
        )}
        <button className="tree-name" title={datasetTooltip(group)} onClick={onOpen}>
          {group.name}
        </button>
        {group.jobs.length > 0 && <span className="muted run-count">{group.jobs.length}</span>}
        <button className="tree-add" aria-label={`New run of ${group.name}`} title="New run" onClick={onNewRun}>+</button>
      </div>
      {menu && <ContextMenu x={menu.x} y={menu.y} items={menu.items} onClose={closeMenu} />}
    </li>
  );
}
