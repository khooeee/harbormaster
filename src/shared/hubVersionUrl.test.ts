import assert from 'node:assert/strict';
import test from 'node:test';
import type { DatasetVersion } from './datasetVersion.ts';
import { hubVersionUrl } from './hubVersionUrl.ts';

const versions: DatasetVersion[] = [
  { ref: '2', tags: ['latest'], publishedAt: '2026-12-02T00:00:00Z', contentHash: 'bbbb' },
  { ref: '1', tags: ['v1.0'], publishedAt: '2026-12-01T00:00:00Z', contentHash: 'aaaa' },
];
const PAGE = 'https://hub.harborframework.com/datasets/acme/widgets';

test('links a recorded digest to its revision page', () => {
  assert.equal(hubVersionUrl('acme/widgets', 'sha256:aaaa', versions), `${PAGE}/1`);
});

test('links a recorded revision or tag', () => {
  assert.equal(hubVersionUrl('acme/widgets', '2', versions), `${PAGE}/2`);
  assert.equal(hubVersionUrl('acme/widgets', 'v1.0', versions), `${PAGE}/1`);
});

test('does not link versions Hub does not list', () => {
  assert.equal(hubVersionUrl('acme/widgets', 'sha256:cccc', versions), null);
  assert.equal(hubVersionUrl('acme/widgets', null, versions), null);
});

test('does not link datasets outside Hub', () => {
  assert.equal(hubVersionUrl('humanevalfix', '1', versions), null);
  assert.equal(hubVersionUrl(null, '1', versions), null);
});
