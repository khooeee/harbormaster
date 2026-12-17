import { useEffect, useRef, useState } from 'react';
import type { ChatState, ChatTarget } from '../../../shared/chat';
import { errorText } from '../../errorText';

export function useChat(target: ChatTarget) {
  const [state, setState] = useState<ChatState | null>();
  const [draft, setDraft] = useState('');
  const [starting, setStarting] = useState(true);
  const [sending, setSending] = useState(false);
  const submitted = useRef<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    let changed = false;
    const unsubscribe = window.chat.onChanged((next) => {
      if (next.chat.id !== target.id) return;
      changed = true;
      setState(next);
      // A retry or a slow save should leave a new draft alone.
      if (next.reply === '') {
        const sent = submitted.current;
        setDraft((text) => text === sent ? '' : text);
      }
    });
    const unsubscribeChunk = window.chat.onChunk(({ id, text }) => {
      if (id !== target.id) return;
      setState((prev) => prev?.reply != null ? { ...prev, reply: prev.reply + text } : prev);
    });

    const open = async () => {
      setStarting(true);
      setError(null);
      try {
        const saved = await window.chat.get(target);
        if (!current) return;
        if (!changed) setState(saved);
        await window.training.serve(target.trainingId, target.variant);
      } catch (err) {
        if (current) setError(errorText(err));
      } finally {
        if (current) setStarting(false);
      }
    };
    void open();
    return () => {
      current = false;
      unsubscribe();
      unsubscribeChunk();
    };
  }, [target, attempt]);

  const busy = sending || state?.reply != null;
  const send = async (text: string | null) => {
    if (busy || (text !== null && !text.trim())) return;
    submitted.current = text;
    setError(null);
    setSending(true);
    try {
      await window.chat.send(target, text);
    } catch (err) {
      setError(errorText(err));
    } finally {
      submitted.current = null;
      setSending(false);
    }
  };
  const stop = () => window.chat.stop(target.id).catch((err: unknown) => setError(errorText(err)));
  return { state, draft, setDraft, error, starting, busy, send, stop, restart: () => setAttempt((value) => value + 1) };
}
