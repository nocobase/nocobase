import { useState } from 'react';

/** The parts of a query that tell whether its first read failed. */
interface FirstLoadQuery {
  readonly data: unknown;
  readonly error: unknown;
  readonly isFetching: boolean;
  readonly refetch: () => Promise<unknown>;
}

export interface FirstLoadFailure {
  readonly error: unknown;
  readonly retrying: boolean;
  readonly retry: () => void;
}

/**
 * Why nothing could be read yet, or null once there is data. TanStack Query forgets the error of a failed first load
 * as soon as it reads again; this keeps the failure on screen until that read settles. `key` names what is read: a
 * failure of another filter or range says nothing about the current one.
 */
export function useFirstLoadFailure(
  query: FirstLoadQuery,
  key: string = '',
): FirstLoadFailure | null {
  const [held, setHeld] = useState<{
    readonly key: string;
    readonly error: unknown;
  } | null>(null);
  const known = query.data !== undefined;
  if (known ? held !== null : held !== null && held.key !== key) setHeld(null);
  else if (!known && query.error && query.error !== held?.error)
    setHeld({ key, error: query.error });
  const error = known
    ? null
    : (query.error ?? (held?.key === key ? held.error : null));
  if (!error) return null;
  return {
    error,
    retrying: query.isFetching,
    retry: () => void query.refetch(),
  };
}
