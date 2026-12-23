import { ApiClientError } from '@nocobase/app-client';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { UsersClient, UserScopeUser } from '../user-client.js';

const PAGE_SIZE = 20;

export interface ScopeCandidates {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  /** Takes what the combobox reports as typed. */
  readonly onInput: (input: string, reason: string) => void;
  readonly items: readonly UserScopeUser[];
  readonly total: number;
  readonly status: 'loading' | 'searching' | 'ready' | 'failed' | 'forbidden';
  readonly loading: boolean;
  readonly loadMore: () => void;
}

/**
 * The people a combobox offers: a server search as the user types, one page at a time. Only the answer for what the
 * search box says now is offered: while a changed term waits for its answer, the previous term's people are not, so
 * none of them is picked by mistake under the new name.
 */
export function useScopeCandidates(
  client: UsersClient,
  {
    disabled,
    onLoad,
  }: {
    readonly disabled?: boolean | undefined;
    readonly onLoad?: (users: readonly UserScopeUser[]) => void;
  } = {},
): ScopeCandidates {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<{
    readonly search: string;
    readonly items: readonly UserScopeUser[];
    readonly page: number;
    readonly total: number;
  }>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<'failed' | 'forbidden'>();
  const request = useRef(0);

  const load = useCallback(
    (term: string, page: number) => {
      const id = ++request.current;
      setLoading(true);
      setError(undefined);
      client.listScopeCandidates({ q: term, page, pageSize: PAGE_SIZE }).then(
        (result) => {
          if (id !== request.current) return;
          onLoad?.(result.items);
          setResults((current) => ({
            search: term,
            page,
            total: result.total,
            // A person who moved to an earlier page while paging is listed once.
            items:
              page > 1 && current?.search === term
                ? [
                    ...current.items,
                    ...result.items.filter(
                      (user) =>
                        !current.items.some((shown) => shown.id === user.id),
                    ),
                  ]
                : result.items,
          }));
          setLoading(false);
        },
        (reason: unknown) => {
          if (id !== request.current) return;
          setError(
            reason instanceof ApiClientError && reason.status === 403
              ? 'forbidden'
              : 'failed',
          );
          setLoading(false);
        },
      );
    },
    [client, onLoad],
  );

  // Searches once typing pauses, while the list is open.
  useEffect(() => {
    const term = query.trim();
    if (!open || term === search) return;
    const timer = setTimeout(() => {
      setSearch(term);
      load(term, 1);
    }, 250);
    return () => clearTimeout(timer);
  }, [query, search, open, load]);

  const term = query.trim();
  const current = results?.search === term ? results : undefined;
  return {
    open,
    onOpenChange: (next) => {
      setOpen(next);
      if (!next || disabled) return;
      // Each opening starts from an empty search, so the previous term is never sent again.
      setQuery('');
      setSearch('');
      load('', 1);
    },
    onInput: (input, reason) => {
      if (reason === 'input-change' || reason === 'input-clear')
        setQuery(input);
    },
    items: current?.items ?? [],
    total: current?.total ?? 0,
    status:
      error ??
      (!current && term
        ? 'searching'
        : loading || !current
          ? 'loading'
          : 'ready'),
    loading,
    loadMore: () => {
      if (current) load(current.search, current.page + 1);
    },
  };
}
