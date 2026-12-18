/** A TOML line without its trailing `#` comment. A `#` inside a string stays. */
export function stripTomlComment(line: string): string {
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
