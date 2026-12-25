import { useState } from 'react';

/** The parts of a query that tell whether its first read failed. */
interface FirstLoadQuery {
  readonly data: unknown;
  readonly error: unknown;
  readonly isPlaceholderData: boolean;
}

/**
 * Why nothing could be read yet, or null once there is data. TanStack Query forgets the error of a failed first load
 * as soon as it reads again; this keeps the failure on screen until that read settles. `key` names what is read: a
 * failure of another tab or filter says nothing about the current one.
 */
export function useFirstLoadFailure(
  query: FirstLoadQuery,
  key: string = '',
): unknown {
  const [held, setHeld] = useState<{
    readonly key: string;
    readonly error: unknown;
  } | null>(null);
  // Rows kept from another query are not an answer to this one.
  const known = query.data !== undefined && !query.isPlaceholderData;
  if (held !== null && (known || held.key !== key)) setHeld(null);
  else if (!known && query.error && query.error !== held?.error)
    setHeld({ key, error: query.error });
  if (known) return null;
  return query.error ?? (held?.key === key ? held.error : null);
}
