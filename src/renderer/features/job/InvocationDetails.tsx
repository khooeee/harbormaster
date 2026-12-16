import { CopyButton } from '../../CopyButton';

export function InvocationDetails({ command }: { command: string[] }) {
  const text = command.join(' ');

  return (
    <details className="invocation">
      <summary>Command</summary>
      <div className="invocation-command">
        <pre>{text}</pre>
        <CopyButton text={text} label="Copy command" />
      </div>
    </details>
  );
}
