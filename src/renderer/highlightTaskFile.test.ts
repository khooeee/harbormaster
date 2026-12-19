import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { highlightTaskFile } from './features/task/highlightTaskFile.ts';

test('task files use their filename or extension to color code', () => {
  const cases = [
    ['environment/Dockerfile', 'FROM debian', 'keyword'],
    ['task.toml', '[agent]\ntimeout_sec = 120', 'property'],
    ['solution/solve.sh', 'echo "hello"', 'string'],
    ['tests/test.PY', 'def test(): pass', 'function'],
    ['instruction.md', 'Create `hello.txt`', 'code-snippet'],
    ['instruction.md', '```python\nreturn 42\n```', 'number'],
  ];
  for (const [path, text, token] of cases) {
    const markup = renderToStaticMarkup(highlightTaskFile(path, text));
    assert.match(markup, new RegExp(`class="token [^"]*\\b${token}\\b`), path);
  }
});

test('highlighting keeps whitespace and displays HTML as source text', () => {
  const text = '\n\t<script>alert("a & b")</script>\r\n';
  const markup = renderToStaticMarkup(highlightTaskFile('page.html', text));
  assert.equal(markup.replace(/<\/?span[^>]*>/g, ''), renderToStaticMarkup(text));
});

test('unknown and large files stay readable as plain text', () => {
  const text = 'print("hello")\n';
  assert.equal(highlightTaskFile('notes.unknown', text), text);
  const large = text.repeat(10_000);
  assert.equal(highlightTaskFile('large.py', large), large);
});
