const ANSI = /\x1b\[[0-9;]*m/g;
const MAX_LINE = 200;

export function runFailureMessage(log: string, exitCode: number | null, signal: string | null): string {
  const reason = exitCode != null ? `exited with code ${exitCode}` : `exited with signal ${signal ?? 'unknown'}`;
  const lastLine = log
    .split('\n')
    .map((line) => line.replace(ANSI, '').trim())
    .filter(Boolean)
    .pop() ?? '';
  const detail = lastLine.length > MAX_LINE ? `${lastLine.slice(0, MAX_LINE)}…` : lastLine;
  return detail ? `harbor ${reason}: ${detail}` : `harbor ${reason}`;
}
