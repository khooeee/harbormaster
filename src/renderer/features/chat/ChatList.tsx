import { useEffect, useState } from 'react';
import type { ChatSummary, ChatTarget } from '../../../shared/chat';
import { formatDateTime } from '../../../shared/formatDateTime';
import type { ModelVariant } from '../../../shared/servedModel';
import { ContextMenu } from '../../ContextMenu';
import { errorText } from '../../errorText';
import { useContextMenu } from '../../useContextMenu';
import './chat.css';

export function ChatList({
  trainingId,
  onOpen,
  onDeleted,
}: {
  trainingId: string;
  onOpen: (target: ChatTarget) => void;
  onDeleted: (id: string) => void;
}) {
  const [variant, setVariant] = useState<ModelVariant>('trained');
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [editing, setEditing] = useState<{ id: string; title: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const { menu, openMenu, closeMenu } = useContextMenu();

  useEffect(() => window.chat.onChanged(({ chat }) => {
    if (chat.trainingId === trainingId) setRevision((value) => value + 1);
  }), [trainingId]);

  useEffect(() => {
    let current = true;
    void window.chat.list(trainingId).then(
      (list) => { if (current) setChats(list); },
      (err) => { if (current) setError(errorText(err)); },
    );
    return () => { current = false; };
  }, [trainingId, revision]);

  const remove = async (chat: ChatSummary) => {
    setError(null);
    try {
      if (await window.chat.remove(chat)) {
        onDeleted(chat.id);
        setRevision((value) => value + 1);
      }
    } catch (err) {
      setError(errorText(err));
    }
  };

  const rename = async (chat: ChatSummary, title: string) => {
    setError(null);
    try {
      await window.chat.rename(chat, title);
      setEditing(null);
      setRevision((value) => value + 1);
    } catch (err) {
      setError(errorText(err));
    }
  };

  return (
    <section className="chat-list">
      <header>
        <h3>Chats</h3>
        <select aria-label="Chat with" value={variant} onChange={(event) => setVariant(event.target.value as ModelVariant)}>
          <option value="trained">Trained model</option>
          <option value="original">Original model</option>
        </select>
        <button onClick={() => onOpen({ trainingId, id: crypto.randomUUID(), variant })}>Chat</button>
      </header>
      {error && <p className="error">{error}</p>}
      {chats.length > 0 && (
        <ul>
          {chats.map((chat) => (
            <li key={chat.id}>
              {editing?.id === chat.id ? (
                <form onSubmit={(event) => { event.preventDefault(); void rename(chat, editing.title); }}>
                  <input
                    autoFocus
                    aria-label="Chat name"
                    value={editing.title}
                    onFocus={(event) => event.target.select()}
                    onChange={(event) => setEditing({ id: chat.id, title: event.target.value })}
                    onKeyDown={(event) => { if (event.key === 'Escape') setEditing(null); }}
                  />
                  <button disabled={!editing.title.trim()}>Save</button>
                  <button type="button" onClick={() => setEditing(null)}>Cancel</button>
                </form>
              ) : (
                <button
                  className="chat-row"
                  onClick={() => onOpen({ trainingId, id: chat.id, variant: chat.variant })}
                  onContextMenu={(event) => openMenu(event, [
                    { label: 'Rename…', onSelect: () => setEditing({ id: chat.id, title: chat.title }) },
                    { label: 'Delete chat…', danger: true, onSelect: () => void remove(chat) },
                  ])}
                >
                  <span className="chat-title" title={chat.title}>{chat.title}</span>
                  <span className="badge">{chat.variant === 'trained' ? 'Trained' : 'Original'}</span>
                  <time className="muted" dateTime={chat.updatedAt}>{formatDateTime(chat.updatedAt)}</time>
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {menu && <ContextMenu {...menu} onClose={closeMenu} />}
    </section>
  );
}
