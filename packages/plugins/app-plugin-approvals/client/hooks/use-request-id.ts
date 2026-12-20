import { createUuid } from '@nocobase/app-client';
import { useCallback, useRef } from 'react';

/**
 * One `requestId` per confirmed operation (ui.md section 1): a retry after a network failure reuses it, and it is
 * dropped once the server answered, with success or a business error.
 */
export function useRequestId(): {
  take: () => string;
  settle: () => void;
} {
  const ref = useRef<string | null>(null);
  const take = useCallback(() => (ref.current ??= createUuid()), []);
  const settle = useCallback(() => {
    ref.current = null;
  }, []);
  return { take, settle };
}
