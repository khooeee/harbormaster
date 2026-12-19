import { memo, useEffect, useState } from 'react';
import type { TaskFileText } from '../../../shared/task';
import { highlightTaskFile } from './highlightTaskFile';
import './taskFilePreview.css';

// Keep the highlighted text intact while the file list is being resized.
export default memo(function TaskFilePreview({ taskDir, path }: { taskDir: string; path: string }) {
  const [content, setContent] = useState<TaskFileText | null>(null);

  useEffect(() => {
    let live = true;
    window.harbor.readTaskFile(taskDir, path).then(
      (next) => live && setContent(next),
      (reason: unknown) => live && setContent({ reason: reason instanceof Error ? reason.message : String(reason) }),
    );
    return () => {
      live = false;
    };
  }, [taskDir, path]);

  if (!content) return null;
  if ('reason' in content) return <p className="muted">{content.reason}</p>;
  return <pre>{highlightTaskFile(path, content.text)}</pre>;
});
