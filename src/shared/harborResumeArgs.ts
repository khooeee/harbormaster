export function harborResumeArgs(jobPath: string): string[] {
  return ['jobs', 'resume', '-p', jobPath];
}
