export const TASK_FILE_LIST_DEFAULT_WIDTH = 260;

/** Leave at least 40% of the viewer for the file, even with a wide app sidebar. */
export function clampTaskFileListWidth(width: number, viewerWidth: number): number {
  const preferred = Number.isFinite(width) ? Math.round(width) : TASK_FILE_LIST_DEFAULT_WIDTH;
  return Math.min(Math.floor(viewerWidth * 0.6), Math.max(140, preferred));
}
