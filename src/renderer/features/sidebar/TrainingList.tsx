import { formatDateTime } from '../../../shared/formatDateTime';
import { formatShortDate } from '../../../shared/formatShortDate';
import type { Training } from '../../../shared/training';
import { ContextMenu } from '../../ContextMenu';
import { useContextMenu } from '../../useContextMenu';
import { RunningSpinner } from './RunningSpinner';

/** The Training section under the datasets. */
export function TrainingList({
  trainings,
  selectedId,
  onOpen,
  onNew,
  onDelete,
}: {
  trainings: Training[];
  selectedId: string | null;
  onOpen: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
}) {
  const { menu, openMenu, closeMenu } = useContextMenu();
  return (
    <section className="training-list" aria-label="Training">
      <div className="sidebar-title">
        <h1>Training</h1>
        <button aria-label="New training" title="New training" onClick={onNew}>+</button>
      </div>
      <ul className="tree-jobs">
        {trainings.length === 0 && <li className="muted">No trainings yet.</li>}
        {trainings.map((training) => (
          <li key={training.id}>
            <button
              className={`tree-job ${training.id === selectedId ? 'selected' : ''}`}
              title={[training.id, training.baseModel, formatDateTime(training.createdAt)].join('\n')}
              onClick={() => onOpen(training.id)}
              onContextMenu={(event) => {
                if (training.status === 'running') return;
                openMenu(event, [{ label: 'Delete training…', danger: true, onSelect: () => onDelete(training.id) }]);
              }}
            >
              {training.status === 'running'
                ? <RunningSpinner />
                : <span className={`dot status-${training.status}`} role="img" aria-label={training.status} />}
              <span className="tree-job-name">{training.id}</span>
              <span className="muted">{formatShortDate(training.createdAt)}</span>
            </button>
          </li>
        ))}
      </ul>
      {menu && <ContextMenu x={menu.x} y={menu.y} items={menu.items} onClose={closeMenu} />}
    </section>
  );
}
