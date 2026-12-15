import assert from 'node:assert/strict';
import test from 'node:test';
import { parseHubDatasets } from './parseHubDatasets.ts';

function row(name: string, version: Record<string, unknown> = {}) {
  return {
    package: { name, org: { name: 'acme' } },
    version: { description: ' Widgets. ', published_at: '2026-12-01T00:00:00Z', yanked_at: null, tasks: [{ count: 3 }], ...version },
  };
}

test('reads hub rows', () => {
  assert.deepEqual(parseHubDatasets([row('widgets')]), [
    { name: 'acme/widgets', description: 'Widgets.', taskCount: 3, publishedAt: '2026-12-01T00:00:00Z' },
  ]);
  assert.equal(parseHubDatasets([row('widgets', { description: null })])[0].description, '');
});

test('skips datasets that cannot be run', () => {
  const rows = [
    row('empty', { tasks: [{ count: 0 }] }),
    row('yanked', { yanked_at: '2026-12-02T00:00:00Z' }),
    { package: { name: 'no-org', org: null }, version: null },
    null,
    row('good'),
  ];
  assert.deepEqual(parseHubDatasets(rows).map((dataset) => dataset.name), ['acme/good']);
});

test('rejects a response that is not a list', () => {
  assert.throws(() => parseHubDatasets({ message: 'permission denied' }), /unexpected dataset list/);
});
