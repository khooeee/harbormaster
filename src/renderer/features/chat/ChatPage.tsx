import { useLayoutEffect, useRef } from 'react';
import type { ChatTarget } from '../../../shared/chat';
import type { ServedModel } from '../../../shared/servedModel';
import { CopyButton } from '../../CopyButton';
import { useChat } from './useChat';
import './chat.css';

export function ChatPage({
  target,
  served,
  onOpenTraining,
  onNew,
}: {
  target: ChatTarget;
  served: ServedModel | null;
  onOpenTraining: (id: string) => void;
  onNew: () => void;
}) {
  const { state, draft, setDraft, error, starting, busy, send, stop, restart } = useChat(target);
  const transcript = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const follow = useRef(true);
  const model = target.variant === 'trained' ? 'Trained model' : 'Original model';
  const ready = served?.trainingId === target.trainingId && served.variant === target.variant && served.status === 'ready';
  const canSend = ready && state !== undefined && !busy && !starting;
  const messages = state?.chat.messages ?? [];
  const unanswered = messages.at(-1)?.role === 'user' && !busy;

  useLayoutEffect(() => {
    const element = transcript.current;
    if (element && follow.current) element.scrollTop = element.scrollHeight;
  }, [state, busy]);

  const submit = (text: string | null) => {
    if (!canSend) return;
    follow.current = true;
    composer.current?.focus();
    void send(text);
  };

  return (
    <div className="chat-page">
      <header className="job-header">
        <div>
          <div className="breadcrumb">
            <button onClick={() => onOpenTraining(target.trainingId)}>{target.trainingId}</button> / {model}
          </div>
          <h2 className="chat-title" title={state?.chat.title}>{state?.chat.title ?? 'New chat'}</h2>
        </div>
        <button disabled={!state || busy} onClick={onNew}>New chat</button>
      </header>
      <div
        className="chat-transcript"
        ref={transcript}
        onScroll={({ currentTarget: el }) => { follow.current = el.scrollHeight - el.clientHeight - el.scrollTop < 40; }}
      >
        {state === null && <p className="empty">Send a message to start a chat with the {model.toLowerCase()}.</p>}
        {messages.map(({ role, content }, index) => (
          <article key={index} className={role === 'user' ? 'chat-user' : 'chat-answer'}>
            <header>
              <strong>{role === 'user' ? 'You' : model}</strong>
              <CopyButton text={content} label="Copy message" />
            </header>
            <div>{content}</div>
          </article>
        ))}
        {state?.reply != null && (
          <article className="chat-answer">
            <header><strong>{model}</strong></header>
            <div>{state.reply || <span className="muted">Thinking…</span>}</div>
          </article>
        )}
        {unanswered && <button disabled={!canSend} onClick={() => submit(null)}>Retry</button>}
      </div>
      <footer>
        {error && <p className="error" role="alert">{error}</p>}
        {starting ? <p className="muted" role="status">Starting model…</p> : (!ready || state === undefined) && (
          <button onClick={restart}>{error ? 'Try again' : 'Start model'}</button>
        )}
        <form onSubmit={(event) => { event.preventDefault(); submit(draft); }}>
          <textarea
            ref={composer}
            autoFocus
            aria-label="Message"
            placeholder="Message…"
            rows={3}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                submit(draft);
              }
            }}
          />
          {busy
            ? <button type="button" className="danger" onClick={() => void stop()}>Stop</button>
            : <button className="primary" disabled={!canSend || !draft.trim()}>Send</button>}
        </form>
      </footer>
    </div>
  );
}
