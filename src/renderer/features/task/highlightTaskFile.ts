import type { RootContent } from 'hast';
import { createElement, type ReactNode } from 'react';
import { refractor } from 'refractor';
import docker from 'refractor/docker';
import toml from 'refractor/toml';
import tsx from 'refractor/tsx';

refractor.register(docker);
refractor.register(toml);
refractor.register(tsx);
refractor.alias({
  bash: 'zsh',
  c: 'h',
  cpp: ['cc', 'cxx', 'hpp'],
  javascript: ['cjs', 'mjs'],
  json: ['jsonc', 'jsonl'],
  python: 'pyi',
  rust: 'rs',
  typescript: ['cts', 'mts'],
});

// Avoid creating tens of thousands of spans for large files. Still show all the text.
const MAX_HIGHLIGHT_CHARS = 100_000;

function languageFor(path: string) {
  const name = path.toLowerCase().split(/[\\/]/).pop() ?? '';
  if (name === 'dockerfile' || name.startsWith('dockerfile.')) return 'docker';
  if (name === 'makefile') return 'makefile';
  return name.includes('.') ? name.split('.').pop() : undefined;
}

// Task files can contain arbitrary markup. Only emit text and spans with token classes.
function renderToken(node: RootContent, key: number): ReactNode {
  if (node.type === 'text') return node.value;
  if (node.type !== 'element') return null;
  return createElement('span', { key, className: node.properties.className?.join(' ') }, node.children.map(renderToken));
}

export function highlightTaskFile(path: string, text: string): ReactNode {
  const language = languageFor(path);
  if (!language || !refractor.registered(language) || text.length > MAX_HIGHLIGHT_CHARS) return text;
  try {
    return refractor.highlight(text, language).children.map(renderToken);
  } catch {
    return text;
  }
}
