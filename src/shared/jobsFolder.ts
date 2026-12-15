/** Name of the folder a jobs directory belongs to: `humanevalfix/jobs` is `humanevalfix`. */
export function jobsFolder(jobsDir: string): string {
  const parts = jobsDir.split('/').filter(Boolean);
  const base = parts.at(-1) ?? jobsDir;
  return base === 'jobs' ? parts.at(-2) ?? base : base;
}
