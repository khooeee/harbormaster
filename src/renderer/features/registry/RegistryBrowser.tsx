import { useMemo, useState } from 'react';
import { findRegistryDatasets, type RegistrySort } from '../../../shared/findRegistryDatasets';
import { formatDate } from '../../../shared/formatDate';
import type { RegistryDataset } from '../../../shared/registryDataset';

const COLUMNS: { sort: RegistrySort; label: string; title: string }[] = [
  { sort: 'name', label: 'Dataset', title: 'Sort by name' },
  { sort: 'tasks', label: 'Tasks', title: 'Sort by most tasks' },
  { sort: 'published', label: 'Published', title: 'Sort by newest' },
];

/** Searchable table of registry datasets. Any other name can be used as typed. */
export function RegistryBrowser({
  datasets,
  loading,
  failed,
  onRefresh,
  onPick,
}: {
  datasets: RegistryDataset[];
  loading: boolean;
  failed: boolean;
  onRefresh: () => void;
  onPick: (dataset: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<RegistrySort>('published');
  const visible = useMemo(() => findRegistryDatasets(datasets, query, sort), [datasets, query, sort]);
  const typed = query.trim();
  const canUseTyped = typed !== '' && !/\s/.test(typed) && !datasets.some((dataset) => dataset.name === typed);

  return (
    <section className="registry-browser">
      <div className="registry-search">
        <input
          autoFocus
          type="search"
          aria-label="Search registry datasets"
          placeholder="Search Harbor Hub, or type a name like humanevalfix@1.0"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {canUseTyped && <button onClick={() => onPick(typed)}>Use “{typed}”</button>}
        <button disabled={loading} onClick={onRefresh}>{loading ? 'Loading…' : 'Refresh'}</button>
      </div>
      {failed && <p className="error">Couldn’t load datasets from Harbor Hub. Refresh to try again, or type a dataset name.</p>}
      {visible.length > 0 && (
        <div className="registry-list">
          <table>
            <thead>
              <tr>
                {COLUMNS.map((column) => (
                  <th key={column.sort} aria-sort={sort !== column.sort ? undefined : column.sort === 'name' ? 'ascending' : 'descending'}>
                    <button className={sort === column.sort ? 'active' : ''} title={column.title} onClick={() => setSort(column.sort)}>{column.label}</button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((dataset) => (
                <tr key={dataset.name} onClick={() => onPick(dataset.name)}>
                  <td>
                    <button className="registry-name">{dataset.name}</button>
                    {dataset.description && <div className="registry-description muted" title={dataset.description}>{dataset.description}</div>}
                  </td>
                  <td>{dataset.taskCount.toLocaleString()}</td>
                  <td>{formatDate(dataset.publishedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {visible.length === 0 && loading && <p className="muted">Loading datasets…</p>}
      {visible.length === 0 && !loading && !failed && <p className="muted">No datasets match this search.</p>}
    </section>
  );
}
