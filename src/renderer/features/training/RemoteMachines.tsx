import { useEffect, useRef, useState } from 'react';
import { validHost } from '../../../shared/trainingTarget';
import { errorText } from '../../errorText';

/** Uses system SSH so Skipper never needs a password or private key. */
export function RemoteMachines({
  hosts, onSave, onClose,
}: {
  hosts: string[];
  onSave: (hosts: string[]) => Promise<void>;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [entry, setEntry] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState('');

  useEffect(() => { dialog.current?.showModal(); }, []);

  const change = async (host: string, remove = false) => {
    setError('');
    setResult('');
    if (!validHost(host)) return setError('Enter an SSH alias, hostname or user@host.');
    setBusy(true);
    try {
      if (remove) {
        await onSave(hosts.filter((name) => name !== host));
      } else {
        const gpu = await window.training.checkHost(host);
        if (!hosts.includes(host)) await onSave([...hosts, host]);
        setResult(`${host} · ${gpu}`);
        setEntry('');
      }
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog className="machines" ref={dialog} onClose={onClose}>
      <form className="run-form" onSubmit={(event) => { event.preventDefault(); void change(entry.trim()); }}>
        <header className="run-header">
          <h2>Remote machines</h2>
          <button type="button" onClick={onClose}>Done</button>
        </header>
        <p className="form-intro">Use a trusted Linux machine with an NVIDIA GPU, Python 3 and uv. Connect once in Terminal first. Skipper uses SSH keys and your SSH config.</p>
        {hosts.map((host) => (
          <div key={host} className="test-controls">
            <span>{host}</span>
            <button type="button" disabled={busy} onClick={() => void change(host)}>Check connection</button>
            <button type="button" disabled={busy} onClick={() => void change(host, true)}>Remove</button>
          </div>
        ))}
        <div className="test-controls">
          <label>SSH host<input placeholder="user@gpu" value={entry} disabled={busy} onChange={(event) => setEntry(event.target.value)} /></label>
          <button className="primary" disabled={busy || !entry.trim()}>Check and add</button>
        </div>
        {busy && <p className="muted">Connecting…</p>}
        {result && <p className="form-intro">{result}</p>}
        {error && <p className="error">{error}</p>}
        <p className="form-intro muted">Removing a machine disconnects Skipper. Its training files stay on the machine.</p>
      </form>
    </dialog>
  );
}
