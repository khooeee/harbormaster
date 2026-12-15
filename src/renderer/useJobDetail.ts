import { useEffect, useState } from 'react';
import type { JobDetail } from '../shared/jobDetail';

/** Loads a job, and reloads it whenever `refreshKey` changes. */
export function useJobDetail(jobPath: string | null, refreshKey: number): { detail: JobDetail | null; error: string | null } {
  const [detail, setDetail] = useState<JobDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    if (!jobPath) {
      setDetail(null);
      return;
    }
    let cancelled = false;
    window.harbor.getJob(jobPath)
      .then((next) => {
        if (!cancelled) setDetail(next);
      })
      .catch((reason: unknown) => {
        if (cancelled) return;
        setDetail(null);
        setError(reason instanceof Error ? reason.message : String(reason));
      });
    return () => {
      cancelled = true;
    };
  }, [jobPath, refreshKey]);

  return { detail, error };
}
