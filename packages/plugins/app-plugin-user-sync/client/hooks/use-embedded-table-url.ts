import type { PaginationState } from '@tanstack/react-table';
import { useSearchParams } from 'react-router';

import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from '../lib/pagination.js';
import {
  readTableUrlState,
  tableUrlKey,
  type TableUrlOptions,
} from './use-table-url-state.js';

/** The tables inside the page of a sync or the drawer of a record. */
export type EmbeddedTable = 'review' | 'items';

/** For `useTableUrlState`. */
export const embeddedTable = (prefix: EmbeddedTable): TableUrlOptions => ({
  prefix,
  replacePages: true,
  defaultPageSize: DEFAULT_PAGE_SIZE,
  pageSizeOptions: PAGE_SIZES,
  sortColumns: [],
});

/** The URL without the state of an embedded table, for where the table is left or starts over. */
export function withoutEmbeddedTable(
  params: URLSearchParams,
  prefix: EmbeddedTable,
): URLSearchParams {
  const next = new URLSearchParams(params);
  for (const name of ['page', 'pageSize', 'filter', 'search'])
    next.delete(tableUrlKey(name, prefix));
  return next;
}

/** The page, the filter and the search of a table that is not the list of its page, kept in the URL for a reload. */
export function useEmbeddedTableUrl<F extends string>(
  prefix: EmbeddedTable,
  filters: readonly F[],
): {
  readonly pagination: PaginationState;
  readonly filter: F | undefined;
  readonly search: string;
  /** Changes the filter, the search or both, and shows what is left from its first page, or from another one. */
  readonly show: (
    change: { readonly filter?: F | ''; readonly search?: string },
    pageIndex?: number,
  ) => void;
} {
  const [params, setParams] = useSearchParams();
  const chosen = params.get(tableUrlKey('filter', prefix));
  const show = (
    change: { readonly filter?: F | ''; readonly search?: string },
    pageIndex = 0,
  ) =>
    setParams(
      (old) => {
        const result = new URLSearchParams(old);
        for (const [name, value] of Object.entries(change))
          if (value) result.set(tableUrlKey(name, prefix), value);
          else result.delete(tableUrlKey(name, prefix));
        const pageKey = tableUrlKey('page', prefix);
        if (pageIndex) result.set(pageKey, String(pageIndex + 1));
        else result.delete(pageKey);
        return result;
      },
      { replace: true },
    );
  return {
    pagination: readTableUrlState(params, embeddedTable(prefix))
      .paginationState,
    filter: filters.find((value) => value === chosen),
    search: params.get(tableUrlKey('search', prefix))?.trim() ?? '',
    show,
  };
}
