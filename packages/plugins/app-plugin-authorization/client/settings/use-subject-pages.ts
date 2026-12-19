import { useCallback, useEffect, useRef, useState } from 'react';

import type { SubjectOption } from '../authorization-client.js';
import { useAuthorizationClient } from '../use-authorization-client.js';

/** How many subjects one page of a picker lists. */
export const SUBJECT_PAGE_SIZE = 20;

/** The subjects listed so far for one subject type and search. */
export interface SubjectPages {
  /** The type and search the list is for, so a stale list is never shown for a new one. */
  readonly key: string;
  readonly items: readonly SubjectOption[];
  readonly total: number;
  readonly page: number;
}

/** Appends `next` to `items`, listing a subject that moved between pages once. */
function merge(
  items: readonly SubjectOption[],
  next: readonly SubjectOption[],
): readonly SubjectOption[] {
  const seen = new Set(items.map((item) => item.id));
  return [...items, ...next.filter((item) => !seen.has(item.id))];
}

/**
 * Lists a subject directory page by page: a new type or search starts again from the first page after a pause in
 * typing, and `loadMore` appends the next page. A response for an earlier type or search is ignored, and a failed
 * next page keeps what is already listed. When the last page leaves a gap, because records were added while paging,
 * the pages listed so far are read again so the list can always be loaded to its end.
 */
export function useSubjectPages({
  path,
  type,
  search,
  enabled = true,
}: {
  readonly path: string;
  readonly type: string;
  readonly search: string;
  readonly enabled?: boolean;
}): {
  readonly key: string;
  readonly result: SubjectPages | undefined;
  readonly error: unknown;
  readonly loadingMore: boolean;
  readonly loadMore: () => void;
  readonly retry: () => void;
} {
  const authz = useAuthorizationClient();
  const key = `${type}\n${search}`;
  const [result, setResult] = useState<SubjectPages>();
  // A failure and a next page being loaded belong to the type and search they were for.
  const [failure, setFailure] = useState<{
    readonly key: string;
    readonly error: unknown;
    readonly more: boolean;
  }>();
  const [moreFor, setMoreFor] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  // A new type or search drops the list at once: coming back to an earlier one waits for its first page again.
  const [listedFor, setListedFor] = useState(key);
  if (listedFor !== key) {
    setListedFor(key);
    setResult(undefined);
    setMoreFor(undefined);
  }
  // Only the latest request may change the list.
  const request = useRef(0);
  const error = failure?.key === key ? failure.error : undefined;
  const loadingMore = moreFor === key;

  useEffect(() => {
    if (!enabled || !type) return;
    const id = ++request.current;
    let active = true;
    // Searching waits for a pause in typing, so each keystroke does not send a request.
    const timer = setTimeout(() => {
      // This first page outdates any next page still on its way, which can no longer clear its own loading state.
      setMoreFor(undefined);
      authz
        .listSubjects(path, type, {
          ...(search ? { search } : {}),
          page: 1,
          pageSize: SUBJECT_PAGE_SIZE,
        })
        .then(
          (page) => {
            if (!active || id !== request.current) return;
            setFailure(undefined);
            setResult({ key, page: 1, ...page });
          },
          (next: unknown) => {
            if (!active || id !== request.current) return;
            setFailure({ key, error: next, more: false });
          },
        );
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [authz, enabled, key, path, search, type, attempt]);

  const loadMore = useCallback(() => {
    if (!result || result.key !== key || loadingMore) return;
    const id = ++request.current;
    const page = result.page + 1;
    const read = (number: number) =>
      authz.listSubjects(path, type, {
        ...(search ? { search } : {}),
        page: number,
        pageSize: SUBJECT_PAGE_SIZE,
      });
    const load = async (): Promise<SubjectPages | undefined> => {
      const next = await read(page);
      const items = merge(result.items, next.items);
      const last = next.items.length < SUBJECT_PAGE_SIZE;
      if (!last) return { key, page, total: next.total, items };
      if (items.length >= next.total)
        return { key, page, total: items.length, items };
      // The last page left a gap: read the listed pages again, in order, for a list without one.
      let fresh: readonly SubjectOption[] = [];
      for (let number = 1; number <= page; number++) {
        if (id !== request.current) return undefined;
        const again = await read(number);
        fresh = merge(fresh, again.items);
        if (again.items.length < SUBJECT_PAGE_SIZE)
          return { key, page: number, total: fresh.length, items: fresh };
        if (number === page)
          return { key, page, total: again.total, items: fresh };
      }
      return undefined;
    };
    setMoreFor(key);
    setFailure(undefined);
    load().then(
      (next) => {
        if (id !== request.current || !next) return;
        setResult(next);
        setMoreFor(undefined);
      },
      (next: unknown) => {
        if (id !== request.current) return;
        setFailure({ key, error: next, more: true });
        setMoreFor(undefined);
      },
    );
  }, [authz, key, loadingMore, path, result, search, type]);

  const retry = useCallback(() => {
    if (failure?.key === key && failure.more) loadMore();
    else {
      setFailure(undefined);
      setAttempt((n) => n + 1);
    }
  }, [failure, key, loadMore]);

  return { key, result, error, loadingMore, loadMore, retry };
}
