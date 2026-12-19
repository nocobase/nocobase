import { useCallback, useEffect, useRef } from 'react';

/**
 * Runs one submission of a form action at a time: a second `submit` while the first is answered does nothing, so a
 * double click or a repeated Enter sends one request. `current()` tells the submission whether the component that
 * started it is still mounted, so a late answer does not update a form that is gone.
 */
export function useExclusiveSubmission(): (
  run: (current: () => boolean) => Promise<void>,
) => Promise<void> {
  const running = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  return useCallback(async (run) => {
    if (running.current) return;
    running.current = true;
    try {
      await run(() => mounted.current);
    } finally {
      running.current = false;
    }
  }, []);
}
