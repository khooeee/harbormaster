import assert from 'node:assert/strict';
import test from 'node:test';
import { datasetVersionLabel } from './datasetVersionLabel.ts';
import { formatDate } from './formatDate.ts';
import { parseHubVersions } from './parseHubVersions.ts';
import { parseLegacyVersions } from './parseLegacyVersions.ts';

const PUBLISHED = '2026-12-03T12:00:00Z';

function row(revision: number, patch: Record<string, unknown> = {}) {
  return { revision, published_at: PUBLISHED, yanked_at: null, tags: [], tasks: [{ count: 3 }], ...patch };
}

test('reads hub versions by revision, with their tags', () => {
  assert.deepEqual(parseHubVersions([row(2, { tags: [{ tag: 'latest' }, { tag: 'v1.2' }], content_hash: 'abcd' }), row(1)]), [
    { ref: '2', tags: ['latest', 'v1.2'], publishedAt: PUBLISHED, contentHash: 'abcd' },
    { ref: '1', tags: [], publishedAt: PUBLISHED, contentHash: null },
  ]);
});

test('skips hub versions that cannot be run', () => {
  const rows = [row(4, { yanked_at: PUBLISHED }), row(3, { tasks: [{ count: 0 }] }), null, row(1)];
  assert.deepEqual(parseHubVersions(rows).map((version) => version.ref), ['1']);
});

test('sorts legacy versions by number, highest first', () => {
  assert.deepEqual(parseLegacyVersions([{ version: '2.0' }, { version: '10.0' }, null]).map((version) => version.ref), ['10.0', '2.0']);
});

test('rejects responses that are not lists', () => {
  assert.throws(() => parseHubVersions({ message: 'denied' }), /unexpected version list/);
  assert.throws(() => parseLegacyVersions({ message: 'denied' }), /unexpected version list/);
});

test('labels versions', () => {
  assert.equal(datasetVersionLabel({ ref: '4', tags: ['v1.2'], publishedAt: PUBLISHED, contentHash: null }), `r4 · v1.2 · ${formatDate(PUBLISHED)}`);
  assert.equal(datasetVersionLabel({ ref: '1.0', tags: [], publishedAt: null, contentHash: null }), '1.0');
});
