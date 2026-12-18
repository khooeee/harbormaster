/** The text of a one-line TOML string in double quotes, or null when `raw` is not one. */
export function unquoteToml(raw: string): string | null {
  const match = raw.trim().match(/^"((?:[^"\\]|\\.)*)"$/);
  if (!match) return null;
  return match[1].replace(/\\(.)/g, '$1');
}
