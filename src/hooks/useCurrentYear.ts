import { useEffect, useState } from 'react';

const MAX_TIMEOUT_MS = 24 * 60 * 60 * 1000; // Re-evaluate daily / across clock shifts safely

/**
 * Returns the current calendar year and automatically updates when the year changes
 * (at midnight on Jan 1 or when the user returns to the app/PWA after a date change).
 */
export function useCurrentYear(): number {
  const [year, setYear] = useState<number>(() => new Date().getFullYear());

  useEffect(() => {
    let timerId: number | undefined;

    const syncYear = () => {
      const now = new Date();
      const currentYear = now.getFullYear();
      setYear((prev) => (prev !== currentYear ? currentYear : prev));

      const nextJan1 = new Date(currentYear + 1, 0, 1, 0, 0, 0, 100).getTime();
      const msUntilNextYear = Math.max(1000, nextJan1 - now.getTime());
      const delay = Math.min(msUntilNextYear, MAX_TIMEOUT_MS);

      window.clearTimeout(timerId);
      timerId = window.setTimeout(syncYear, delay);
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        syncYear();
      }
    };

    syncYear();
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      window.clearTimeout(timerId);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, []);

  return year;
}
