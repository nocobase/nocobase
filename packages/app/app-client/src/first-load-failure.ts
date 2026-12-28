import { useState } from 'react';

/** The parts of a TanStack Query result that tell whether its first read failed. */
export interface FirstLoadQuery {
  readonly data: unknown;
  readonly error: unknown;
  readonly isFetching: boolean;
  /** Set while the rows of another query stand in, which are not an answer to this one. */
  readonly isPlaceholderData?: boolean;
  readonly refetch: () => Promise<unknown>;
}

export interface FirstLoadFailure {
  readonly error: unknown;
  /** Whether the failed read is running again. */
  readonly retrying: boolean;
  readonly retry: () => void;
}

/**
 * Why nothing could be read yet, or null once there is data; show it with `ListError`. TanStack Query forgets the
 * error of a failed first load as soon as it reads again; this keeps the failure on screen until that read settles.
 * `key` names what is read: a failure of another filter, tab or range says nothing about the current one.
 */
export function useFirstLoadFailure(
  query: FirstLoadQuery,
  key: string = '',
): FirstLoadFailure | null {
  const [held, setHeld] = useState<{
    readonly key: string;
    readonly error: unknown;
  } | null>(null);
  const known = query.data !== undefined && !query.isPlaceholderData;
  if (held !== null && (known || held.key !== key)) setHeld(null);
  else if (!known && query.error && query.error !== held?.error)
    setHeld({ key, error: query.error });
  if (known) return null;
  const error = query.error ?? (held?.key === key ? held.error : null);
  if (!error) return null;
  return {
    error,
    retrying: query.isFetching,
    retry: () => void query.refetch(),
  };
}
