import assert from 'node:assert/strict';
import test from 'node:test';
import { parseDatasetManifest } from './datasetManifest.ts';

const TOML = `# Dataset manifest for acme/widgets
# Add tasks using: harbor add <org>/<name>

schema_version = "1.0"

[dataset]
name = "acme/widgets"
description = "Widgets for C# and \\"quoted\\" things"
authors = [ { name = "Me", email = "me@example.com" } ]
keywords = ["a", "b"]

[[tasks]]
name = "acme/first"
digest = "sha256:${'a'.repeat(64)}"

[[tasks]]
name = "acme/second"
digest = "sha256:${'b'.repeat(64)}"

[[files]]
path = "metric.py"
digest = "sha256:${'c'.repeat(64)}"
`;

test('parses dataset manifest', () => {
  const manifest = parseDatasetManifest(TOML);
  assert.equal(manifest.name, 'acme/widgets');
  assert.equal(manifest.description, 'Widgets for C# and "quoted" things');
  assert.equal(manifest.tasks.length, 2);
  assert.equal(manifest.tasks[0].name, 'acme/first');
  assert.equal(manifest.tasks[1].digest, `sha256:${'b'.repeat(64)}`);
  assert.equal(manifest.files.length, 1);
  assert.equal(manifest.files[0].path, 'metric.py');
});

test('parses empty manifest', () => {
  const manifest = parseDatasetManifest('[dataset]\nname = "acme/empty"\n');
  assert.equal(manifest.name, 'acme/empty');
  assert.deepEqual(manifest.tasks, []);
  assert.deepEqual(manifest.files, []);
});
