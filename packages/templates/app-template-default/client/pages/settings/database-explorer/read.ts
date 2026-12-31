import { ApiClientError } from '@nocobase/app-client';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

export type ReadState<T> =
  | { readonly status: 'loading' }
  | {
      readonly status: 'error';
      readonly error: unknown;
      /** The same read is running again; its failure stays in place until it settles. */
      readonly retrying: boolean;
    }
  | { readonly status: 'ready'; readonly data: T };

/** What a read is given: a signal that fires when its result is no longer wanted, and whether to bypass caches. */
export interface ReadContext {
  readonly signal: AbortSignal;
  /** True for a read started by `reload()`: the person asked for current data, not what the server cached. */
  readonly refresh: boolean;
}

/** Whether a read is under way, for the first time or again after a failure. */
export function isReading(state: ReadState<unknown>): boolean {
  return (
    state.status === 'loading' || (state.status === 'error' && state.retrying)
  );
}

/** Tells the page whether one part of it (`part`) is reading, and that it stopped when the part goes away. */
export type ReportReading = (part: string, reading: boolean) => void;

/** Reports `reading` for `part` while it changes, and `false` when the part unmounts. */
export function useReportReading(
  report: ReportReading,
  part: string,
  reading: boolean,
): void {
  useEffect(() => {
    report(part, reading);
  }, [report, part, reading]);
  useEffect(() => () => report(part, false), [report, part]);
}

/**
 * Reads what `key` names and returns only a result that belongs to it.
 *
 * Each result is stored with the key it was read for, so after a switch the
 * previous selection's data, error or late response is never shown under the
 * new one: until the new read settles the state is `loading`. A failure read
 * again keeps showing, with `retrying` set, until the retry settles. A read that is
 * no longer wanted is also cancelled, so a long listing of the previous
 * connection stops requesting pages instead of running on in the background.
 */
export function useRead<T>(
  key: string | null,
  load: (context: ReadContext) => Promise<T>,
): ReadState<T> & { readonly reload: () => void } {
  const [attempt, setAttempt] = useState(0);
  // The read restarts only when `key` or the attempt changes; the latest loader is read when it does.
  const loadRef = useRef(load);
  const keyRef = useRef(key);
  useLayoutEffect(() => {
    loadRef.current = load;
    keyRef.current = key;
  });
  // Which attempt of which key `reload()` asked for. Compared rather than consumed, so running the effect twice
  // for the same attempt (as React's development mode does) still asks for fresh data both times.
  const refreshRef = useRef<{ key: string | null; attempt: number }>(undefined);
  const [result, setResult] = useState<{
    readonly key: string;
    readonly attempt: number;
    readonly state: ReadState<T>;
  }>();
  useEffect(() => {
    if (key === null) return;
    const controller = new AbortController();
    const requested = refreshRef.current;
    const refresh = requested?.key === key && requested.attempt === attempt;
    loadRef.current({ signal: controller.signal, refresh }).then(
      (data) => {
        if (!controller.signal.aborted)
          setResult({ key, attempt, state: { status: 'ready', data } });
      },
      (error: unknown) => {
        if (!controller.signal.aborted)
          setResult({
            key,
            attempt,
            state: { status: 'error', error, retrying: false },
          });
      },
    );
    return () => controller.abort();
  }, [key, attempt]);
  const reload = useCallback(
    () =>
      setAttempt((value) => {
        refreshRef.current = { key: keyRef.current, attempt: value + 1 };
        return value + 1;
      }),
    [],
  );
  let state: ReadState<T> = { status: 'loading' };
  if (result?.key === key) {
    if (result.attempt === attempt) state = result.state;
    else if (result.state.status === 'error')
      state = { ...result.state, retrying: true };
  }
  return { ...state, reload };
}

export type Failure =
  | 'unauthenticated'
  | 'forbidden'
  | 'connectionNotFound'
  | 'tableNotFound'
  | 'unresolvable'
  | 'nameConflict'
  | 'tableNameConflict'
  | 'readDenied'
  | 'invalidRequest'
  | 'timeout'
  | 'unavailable'
  | 'failed';

/**
 * Maps a failed read to what the person can do about it, using the API's stable reasons rather than its message.
 * `scope` says what was being read: the same naming conflict stops a whole listing but only one table's details.
 */
export function describeFailure(
  error: unknown,
  scope: 'list' | 'table' = 'table',
): Failure {
  if (!(error instanceof ApiClientError)) return 'failed';
  if (error.status === 401) return 'unauthenticated';
  if (error.status === 403) return 'forbidden';
  switch (error.reason) {
    case 'CONNECTION_NOT_FOUND':
      return 'connectionNotFound';
    case 'COLLECTION_NOT_FOUND':
      return 'tableNotFound';
    case 'COLLECTION_UNRESOLVABLE':
      // A naming conflict is named on its own, in terms of what failed to load: the list, or this one table.
      if (!resolutionIssues(error.payload).includes('COLLECTION_NAME_CONFLICT'))
        return 'unresolvable';
      return scope === 'list' ? 'nameConflict' : 'tableNameConflict';
    case 'SCHEMA_READ_DENIED':
      return 'readDenied';
    case 'INVALID_LIST_OPTIONS':
    case 'INVALID_INPUT':
      return 'invalidRequest';
    case 'INSPECTION_TIMEOUT':
      return 'timeout';
    case 'CONNECTION_UNAVAILABLE':
    case 'CONNECTION_UNREACHABLE':
    case 'DATABASE_UNAVAILABLE':
      return 'unavailable';
    default:
      // A stale page token among them: reading again starts the listing over, which is what retrying does.
      return 'failed';
  }
}

/** The resolution issue codes a `COLLECTION_UNRESOLVABLE` answer lists in `error.metadata.issues`. */
function resolutionIssues(payload: unknown): string[] {
  const issues = (
    payload as { error?: { metadata?: { issues?: unknown } } } | undefined
  )?.error?.metadata?.issues;
  return Array.isArray(issues)
    ? issues.filter((issue): issue is string => typeof issue === 'string')
    : [];
}

/**
 * Whether trying the same read again can help. A denied schema read, a table
 * whose definition does not resolve and a request the server refused stay the
 * same until someone changes the database or its configuration.
 */
export function canRetry(failure: Failure): boolean {
  return (
    failure === 'unavailable' || failure === 'timeout' || failure === 'failed'
  );
}

/** Whether a media query matches, following changes; true where the environment cannot evaluate one. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      if (typeof window.matchMedia !== 'function') return () => undefined;
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () =>
      typeof window.matchMedia === 'function'
        ? window.matchMedia(query).matches
        : true,
  );
}

/**
 * The width an element is actually given, following resizes; undefined until
 * measured or where it cannot be. The viewport says nothing about a panel
 * beside a navigation sidebar or an assistant, so layouts that depend on room
 * ask the element itself.
 */
export function useElementWidth(): [
  (element: HTMLElement | null) => void,
  number | undefined,
] {
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [width, setWidth] = useState<number>();
  useEffect(() => {
    if (!element || typeof ResizeObserver === 'undefined') return;
    // The observer reports once when it starts, then on every resize.
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(entry.contentRect.width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return [setElement, width];
}
