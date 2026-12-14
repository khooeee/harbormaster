import type { CliResult } from '../../../shared/benchmark';

export function CliResultView({ result, onDismiss }: { result: CliResult; onDismiss: () => void }) {
  const text = [result.stdout, result.stderr].filter((part) => part.trim()).join('\n');
  return (
    <section className={`cli-result ${result.ok ? 'ok' : 'error'}`}>
      <header>
        <strong>{result.ok ? 'Done' : `Failed${result.exitCode != null ? ` (exit ${result.exitCode})` : ''}`}</strong>
        <button onClick={onDismiss}>Dismiss</button>
      </header>
      {text && <pre>{text.trim()}</pre>}
    </section>
  );
}
