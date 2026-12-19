import { useEffect, useRef } from 'react';

/** Tells `onDirtyChange` whenever `dirty` changes, and that nothing is unsaved once the form goes away. */
export function useReportDirty(
  dirty: boolean,
  onDirtyChange: ((dirty: boolean) => void) | undefined,
): void {
  const reportRef = useRef(onDirtyChange);
  useEffect(() => {
    reportRef.current = onDirtyChange;
  }, [onDirtyChange]);
  useEffect(() => {
    reportRef.current?.(dirty);
  }, [dirty]);
  useEffect(() => () => reportRef.current?.(false), []);
}
