import { useState } from 'react';

export function InvocationDetails({ command }: { command: string[] }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(command.join(' '));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <details className="invocation">
      <summary>Command</summary>
      <pre onClick={copy}>{command.join(' ')}</pre>
      <p className="muted invocation-hint">{copied ? 'Copied to clipboard' : 'Click command to copy'}</p>
    </details>
  );
}
