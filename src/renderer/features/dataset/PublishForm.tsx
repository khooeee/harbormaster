import { useState } from 'react';
import type { PublishRequest } from '../../../shared/dataset';

export function PublishForm({ busy, onPublish }: { busy: boolean; onPublish: (options: Omit<PublishRequest, 'paths'>) => void }) {
  const [tags, setTags] = useState('');
  const [visibility, setVisibility] = useState<PublishRequest['visibility']>('private');
  const publish = () => onPublish({ tags: tags.split(',').map((tag) => tag.trim()).filter(Boolean), visibility });

  return (
    <div className="run-form">
      <div className="field-row">
        <label>Tags<input value={tags} onChange={(event) => setTags(event.target.value)} placeholder="comma-separated, latest is implicit" /></label>
        <label>Visibility
          <select value={visibility} onChange={(event) => setVisibility(event.target.value as PublishRequest['visibility'])}>
            <option value="private">private</option>
            <option value="public">public</option>
          </select>
        </label>
      </div>
      <div className="form-actions">
        <button className="primary" disabled={busy} onClick={publish}>{busy ? 'Publishing…' : 'Publish'}</button>
      </div>
      <p className="muted">Publish runs in the background; follow it under CLI runs below.</p>
    </div>
  );
}
