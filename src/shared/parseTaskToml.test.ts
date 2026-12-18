import assert from 'node:assert/strict';
import test from 'node:test';
import { parseTaskToml } from './parseTaskToml.ts';
import { taskField } from './taskField.ts';

const TOML = `version = "1.0"

[task]
name = "cookbook/hello-world" # the registry name

[metadata]
author_name = "Alex Shaw"
difficulty = "easy"
tags = ["trivial", "a, b"]
keywords = [
  "one", # first
  'two',
]
notes = """
Line one
Line two
"""

[verifier]
timeout_sec = 120.0

[environment]
memory = "2G"
`;

test('parseTaskToml reads tables, strings, numbers, and arrays as display text', () => {
  const config = parseTaskToml(TOML);
  assert.deepEqual(config.map((section) => section.name), ['', 'task', 'metadata', 'verifier', 'environment']);
  assert.equal(taskField(config, '', 'version'), '1.0');
  assert.equal(taskField(config, 'task', 'name'), 'cookbook/hello-world');
  assert.equal(taskField(config, 'metadata', 'difficulty'), 'easy');
  assert.equal(taskField(config, 'metadata', 'tags'), 'trivial, a, b');
  assert.equal(taskField(config, 'metadata', 'keywords'), 'one, two');
  assert.equal(taskField(config, 'metadata', 'notes'), 'Line one\nLine two');
  assert.equal(taskField(config, 'verifier', 'timeout_sec'), '120.0');
  assert.equal(taskField(config, 'metadata', 'category'), null);
});

test('parseTaskToml skips lines it does not understand', () => {
  assert.deepEqual(parseTaskToml('not toml\n[task]\nname = "x"\n???'), [{ name: 'task', entries: [{ key: 'name', value: 'x' }] }]);
});
