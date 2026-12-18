import { stripTomlComment } from './stripTomlComment.ts';
import type { TomlSection } from './task.ts';
import { unquoteToml } from './unquoteToml.ts';

const KEY_VALUE = /^([A-Za-z0-9_.\-"]+)\s*=\s*(.*)$/;
const HEADER = /^\[\[?\s*([^\]]+?)\s*\]\]?$/;

/** Net `[` minus `]` outside strings. */
function bracketDepth(text: string): number {
  let depth = 0;
  let quote: string | null = null;
  for (const ch of text) {
    if (quote) {
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '[') {
      depth += 1;
    } else if (ch === ']') {
      depth -= 1;
    }
  }
  return depth;
}

/** Splits array items on commas outside strings and brackets. */
function splitItems(inner: string): string[] {
  const items: string[] = [];
  let current = '';
  let depth = 0;
  let quote: string | null = null;
  for (const ch of inner) {
    if (quote) {
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '[' || ch === '{') {
      depth += 1;
    } else if (ch === ']' || ch === '}') {
      depth -= 1;
    } else if (ch === ',' && depth === 0) {
      items.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  if (current.trim()) items.push(current.trim());
  return items;
}

/** A value as display text: strings without quotes, arrays joined with commas, anything else as written. */
function displayValue(raw: string): string {
  const text = raw.trim();
  const literal = text.match(/^'([^']*)'$/);
  if (literal) return literal[1];
  const quoted = unquoteToml(text);
  if (quoted != null) return quoted;
  if (text.startsWith('[') && text.endsWith(']')) return splitItems(text.slice(1, -1)).map(displayValue).join(', ');
  return text;
}

/** Reads a `task.toml` for display. Tolerant: lines it does not understand are skipped. */
export function parseTaskToml(toml: string): TomlSection[] {
  const sections: TomlSection[] = [{ name: '', entries: [] }];
  const add = (key: string, value: string) => sections.at(-1)!.entries.push({ key: key.replaceAll('"', ''), value });
  let multiline: { key: string; close: string; lines: string[] } | null = null;
  let array: { key: string; text: string } | null = null;

  for (const rawLine of toml.split('\n')) {
    if (multiline) {
      const end = rawLine.indexOf(multiline.close);
      if (end < 0) {
        multiline.lines.push(rawLine);
        continue;
      }
      multiline.lines.push(rawLine.slice(0, end));
      add(multiline.key, multiline.lines.join('\n').trim());
      multiline = null;
      continue;
    }
    const line = stripTomlComment(rawLine).trim();
    if (array) {
      array.text += ` ${line}`;
      if (bracketDepth(array.text) <= 0) {
        add(array.key, displayValue(array.text));
        array = null;
      }
      continue;
    }
    if (!line) continue;
    const header = line.match(HEADER);
    if (header) {
      sections.push({ name: header[1], entries: [] });
      continue;
    }
    const pair = line.match(KEY_VALUE);
    if (!pair) continue;
    const [, key, value] = pair;
    const open = value.slice(0, 3);
    if (open === '"""' || open === "'''") {
      const rest = rawLine.slice(rawLine.indexOf(open) + 3);
      const end = rest.indexOf(open);
      if (end >= 0) add(key, rest.slice(0, end).trim());
      else multiline = { key, close: open, lines: [rest] };
    } else if (value.startsWith('[') && bracketDepth(value) > 0) {
      array = { key, text: value };
    } else {
      add(key, displayValue(value));
    }
  }
  return sections.filter((section) => section.entries.length > 0);
}
