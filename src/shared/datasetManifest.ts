export interface DatasetTaskRef {
  name: string;
  digest: string;
}

export interface DatasetFileRef {
  path: string;
  digest: string;
}

export interface DatasetManifest {
  name: string;
  description: string;
  tasks: DatasetTaskRef[];
  files: DatasetFileRef[];
}

interface Section {
  kind: 'dataset' | 'task' | 'file' | 'other';
}

function unquote(raw: string): string | null {
  const match = raw.trim().match(/^"((?:[^"\\]|\\.)*)"$/);
  if (!match) return null;
  return match[1].replace(/\\(.)/g, '$1');
}

function stripComment(line: string): string {
  let inString = false;
  let escaped = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (escaped) {
      escaped = false;
    } else if (inString && ch === '\\') {
      escaped = true;
    } else if (ch === '"') {
      inString = !inString;
    } else if (!inString && ch === '#') {
      return line.slice(0, i);
    }
  }
  return line;
}

function splitKeyValue(line: string): [string, string] | null {
  const match = line.match(/^([A-Za-z0-9_-]+)\s*=\s*(.+)$/);
  if (!match) return null;
  return [match[1], match[2].trim()];
}

export function parseDatasetManifest(toml: string): DatasetManifest {
  const manifest: DatasetManifest = { name: '', description: '', tasks: [], files: [] };
  let section: Section['kind'] = 'other';
  let currentTask: DatasetTaskRef | null = null;
  let currentFile: DatasetFileRef | null = null;

  for (const rawLine of toml.split('\n')) {
    const line = stripComment(rawLine).trim();
    if (!line) continue;

    if (line === '[dataset]') {
      section = 'dataset';
      currentTask = null;
      currentFile = null;
      continue;
    }
    if (line === '[[tasks]]') {
      section = 'task';
      currentTask = { name: '', digest: '' };
      manifest.tasks.push(currentTask);
      currentFile = null;
      continue;
    }
    if (line === '[[files]]') {
      section = 'file';
      currentFile = { path: '', digest: '' };
      manifest.files.push(currentFile);
      currentTask = null;
      continue;
    }
    if (line.startsWith('[')) {
      section = 'other';
      currentTask = null;
      currentFile = null;
      continue;
    }

    const pair = splitKeyValue(line);
    if (!pair) continue;
    const [key, rawValue] = pair;
    const value = unquote(rawValue);
    if (value == null) continue;

    if (section === 'dataset') {
      if (key === 'name') manifest.name = value;
      else if (key === 'description') manifest.description = value;
    } else if (section === 'task' && currentTask) {
      if (key === 'name') currentTask.name = value;
      else if (key === 'digest') currentTask.digest = value;
    } else if (section === 'file' && currentFile) {
      if (key === 'path') currentFile.path = value;
      else if (key === 'digest') currentFile.digest = value;
    }
  }

  return manifest;
}
