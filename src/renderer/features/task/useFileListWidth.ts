import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { clampTaskFileListWidth, TASK_FILE_LIST_DEFAULT_WIDTH } from '../../../shared/taskFileListWidth';

export function useFileListWidth() {
  const viewer = useRef<HTMLDivElement>(null);
  const [viewerWidth, setViewerWidth] = useState(0);
  const [preferredWidth, setPreferredWidth] = useState(TASK_FILE_LIST_DEFAULT_WIDTH);

  useLayoutEffect(() => {
    const element = viewer.current;
    if (!element) return;
    const measure = () => setViewerWidth(element.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let live = true;
    void window.harbor.getEphemeral().then(({ taskFileListWidth }) => {
      if (live && taskFileListWidth !== undefined) setPreferredWidth(taskFileListWidth);
    });
    return () => {
      live = false;
    };
  }, []);

  // Shrinking the window temporarily should not overwrite the user's choice.
  const width = clampTaskFileListWidth(preferredWidth, viewerWidth);
  const resize = (next: number) => {
    const clamped = clampTaskFileListWidth(next, viewerWidth);
    setPreferredWidth(clamped);
    void window.harbor.updateEphemeral({ taskFileListWidth: clamped });
  };
  return { viewer, width, resize };
}
