/**
 * Paging a list the page already holds in full: the settings lists (model services, runtimes, skills) are read whole,
 * then searched, filtered and shown a page at a time in the browser (`ListPagination` draws the controls).
 */
import { useState } from 'react';

export const LIST_PAGE_SIZE = 20;

export interface ClientPage<T> {
  /** The rows of the page shown. */
  readonly rows: readonly T[];
  /** 1-based, kept within the pages there are. */
  readonly page: number;
  readonly pages: number;
  readonly total: number;
  readonly setPage: (page: number) => void;
}

/**
 * One page of `items`. Changing `resetKey` (the search and filters) goes back to the first page; a page past the end,
 * after rows went away, shows the last one.
 */
export function useClientPage<T>(
  items: readonly T[],
  resetKey: string,
  pageSize: number = LIST_PAGE_SIZE,
): ClientPage<T> {
  const [state, setState] = useState({ key: resetKey, page: 1 });
  // A new search or filter starts again from the first page (React's adjust-state-while-rendering pattern).
  if (state.key !== resetKey) setState({ key: resetKey, page: 1 });
  const requested = state.key === resetKey ? state.page : 1;
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Math.min(Math.max(1, requested), pages);
  return {
    rows: items.slice((page - 1) * pageSize, page * pageSize),
    page,
    pages,
    total: items.length,
    setPage: (next) => setState({ key: resetKey, page: next }),
  };
}
