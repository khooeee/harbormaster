import { lazy, Suspense, useState } from 'react';
import type { TaskFile } from '../../../shared/task';
import { TASK_FILE_LIST_DEFAULT_WIDTH } from '../../../shared/taskFileListWidth';
import { PanelResizer } from '../../PanelResizer';
import { useFileListWidth } from './useFileListWidth';

const INSTRUCTION = 'instruction.md';
const TaskFilePreview = lazy(() => import('./TaskFilePreview'));

const formatSize = (bytes: number) => (bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`);

/** The files in a task folder, with the picked one's text beside the list. Opens on the instruction. */
export function TaskFiles({ taskDir, files }: { taskDir: string; files: TaskFile[] }) {
  const { viewer, width, resize } = useFileListWidth();
  const [picked, setPicked] = useState(files.some((file) => file.path === INSTRUCTION) ? INSTRUCTION : null);

  return (
    <section className="task-files">
      <h4>Files</h4>
      <div ref={viewer} className="task-files-body" style={{ gridTemplateColumns: `${width}px 1px minmax(0, 1fr)` }}>
        <ul>
          {files.map((file) => (
            <li key={file.path}>
              <button className={file.path === picked ? 'active' : undefined} onClick={() => setPicked(file.path)}>
                <span>{file.path}</span>
                <span className="muted">{formatSize(file.size)}</span>
              </button>
            </li>
          ))}
        </ul>
        <PanelResizer width={width} onResize={resize} defaultWidth={TASK_FILE_LIST_DEFAULT_WIDTH} />
        {picked ? (
          <Suspense fallback={null}>
            <TaskFilePreview key={picked} taskDir={taskDir} path={picked} />
          </Suspense>
        ) : (
          <p className="muted">Pick a file to read it.</p>
        )}
      </div>
    </section>
  );
}
