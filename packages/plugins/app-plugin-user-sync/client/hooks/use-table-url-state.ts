import { useEffect, useRef, useState } from 'react';
import { useTranslation } from '@nocobase/i18n/client';
import { USER_SYNC_NAMESPACE } from '../namespace.js';
import { useLocation, useSearchParams } from 'react-router';
import type {
  OnChangeFn,
  PaginationState,
  SortingState,
} from '@tanstack/react-table';

/** A bounded recovery failed because concurrent writes kept moving the final page. */
export class ListRecoveryError extends Error {}

const sizes = [10, 20, 50, 100] as const;

/** The query keys a table owns: its page, page size and sorting. A list's return target forwards these. */
export const TABLE_URL_KEYS = [
  'page',
  'pageSize',
  'sort',
  'order',
  'orderBy',
] as const;

export interface TableUrlOptions {
  defaultPageSize?: number;
  pageSizeOptions?: readonly number[];
  sortColumns: readonly string[];
  defaultSorting?: SortingState;
  /** Match the existing endpoint contract; do not translate URLs on upgrade. */
  sortFormat?: 'sort-order' | 'orderBy';
  rowCount?: number;
  active?: boolean;
  revision?: number;
  /** Tells the keys of a table inside a page or a drawer from those of the list below it, which the URL still holds. */
  prefix?: string;
  /** Turn pages without a history entry, where going back leaves the drawer or ends the sync. */
  replacePages?: boolean;
}

/** The name of a key in the URL, such as `page`, or `itemsPage` with the prefix `items`. */
export function tableUrlKey(name: string, prefix = ''): string {
  return prefix ? `${prefix}${name[0].toUpperCase()}${name.slice(1)}` : name;
}

/** One parser for both the visible controls and the request. */
export function readTableUrlState(
  params: URLSearchParams,
  {
    defaultPageSize = 10,
    pageSizeOptions = sizes,
    sortColumns,
    defaultSorting = [],
    sortFormat = 'sort-order',
    prefix,
  }: TableUrlOptions,
): {
  readonly paginationState: PaginationState;
  readonly sortingState: SortingState;
} {
  const get = (name: string) => params.get(tableUrlKey(name, prefix));
  const page = Number(get('page'));
  const size = Number(get('pageSize'));
  const fallback = defaultSorting.filter((sort) =>
    sortColumns.includes(sort.id),
  );
  const fields =
    sortFormat === 'orderBy'
      ? (get('orderBy') ?? '').split(',').map((part) => {
          const [id, direction = 'asc', ...rest] = part.trim().split(/\s+/u);
          return { id, direction: rest.length ? '' : direction };
        })
      : [
          {
            id: get('sort') ?? sortColumns[0],
            direction: get('order'),
          },
        ];
  const valid = fields.every(
    ({ id, direction }) =>
      id &&
      sortColumns.includes(id) &&
      (direction === 'asc' || direction === 'desc'),
  );
  const sortingState: SortingState = valid
    ? fields
        .filter(
          (field, index) =>
            fields.findIndex((other) => other.id === field.id) === index,
        )
        .map(({ id, direction }) => ({ id, desc: direction === 'desc' }))
    : fallback;
  return {
    paginationState: {
      pageIndex: Number.isSafeInteger(page) && page > 0 ? page - 1 : 0,
      pageSize: pageSizeOptions.includes(size) ? size : defaultPageSize,
    },
    sortingState,
  };
}

export interface TableUrlState {
  readonly error: ListRecoveryError | undefined;
  readonly paginationState: PaginationState;
  readonly onPaginationChange: OnChangeFn<PaginationState>;
  readonly sortingState: SortingState;
  readonly onSortingChange: OnChangeFn<SortingState>;
  readonly sortableColumns: readonly string[];
  readonly pageSizeOptions: readonly number[];
}

/** Keep list position shareable across overlays, refresh and browser history. */
export function useTableUrlState({
  defaultPageSize = 10,
  pageSizeOptions = sizes,
  sortColumns,
  rowCount,
  active = true,
  revision = 0,
  defaultSorting = [],
  sortFormat = 'sort-order',
  prefix,
  replacePages = false,
}: TableUrlOptions): TableUrlState {
  const [params, setParams] = useSearchParams();
  const { paginationState, sortingState } = readTableUrlState(params, {
    defaultPageSize,
    pageSizeOptions,
    sortColumns,
    defaultSorting,
    sortFormat,
    prefix,
  });
  const pageKey = tableUrlKey('page', prefix);
  const { pageIndex, pageSize } = paginationState;
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const { pathname } = useLocation();
  const contextParams = new URLSearchParams(params);
  contextParams.delete(pageKey);
  const context = JSON.stringify([
    pathname,
    contextParams.toString(),
    revision,
  ]);
  const correctionsRef = useRef({ context, attempts: 0, expectedPage: -1 });
  const [blocked, setBlocked] = useState<string>();
  const onPaginationChange: OnChangeFn<PaginationState> = (updater) => {
    const next =
      typeof updater === 'function' ? updater(paginationState) : updater;
    setParams(
      (old) => {
        const result = new URLSearchParams(old);
        const size = pageSizeOptions.includes(next.pageSize)
          ? next.pageSize
          : defaultPageSize;
        const index =
          size !== pageSize ||
          !Number.isSafeInteger(next.pageIndex) ||
          next.pageIndex < 0
            ? 0
            : next.pageIndex;
        result.set(pageKey, String(index + 1));
        result.set(tableUrlKey('pageSize', prefix), String(size));
        return result;
      },
      { replace: replacePages },
    );
  };
  const onSortingChange: OnChangeFn<SortingState> = (updater) => {
    const next =
      typeof updater === 'function' ? updater(sortingState) : updater;
    setParams(
      (old) => {
        const result = new URLSearchParams(old);
        result.delete(pageKey);
        if (sortFormat === 'orderBy') {
          const valid = next.filter((sort) => sortColumns.includes(sort.id));
          if (valid.length)
            result.set(
              tableUrlKey('orderBy', prefix),
              valid
                .map((sort) => `${sort.id}${sort.desc ? ' desc' : ''}`)
                .join(','),
            );
          else result.delete(tableUrlKey('orderBy', prefix));
        } else if (next[0] && sortColumns.includes(next[0].id)) {
          result.set(tableUrlKey('sort', prefix), next[0].id);
          result.set(
            tableUrlKey('order', prefix),
            next[0].desc ? 'desc' : 'asc',
          );
        } else {
          result.delete(tableUrlKey('sort', prefix));
          result.delete(tableUrlKey('order', prefix));
        }
        return result;
      },
      { replace: true },
    );
  };
  // Only pass a count for the current, successfully loaded query.
  useEffect(() => {
    if (
      !active ||
      rowCount === undefined ||
      !Number.isSafeInteger(rowCount) ||
      rowCount < 0
    )
      return;
    if (
      correctionsRef.current.context !== context ||
      (correctionsRef.current.expectedPage !== -1 &&
        correctionsRef.current.expectedPage !== pageIndex)
    )
      correctionsRef.current = { context, attempts: 0, expectedPage: -1 };
    const lastPage = Math.max(0, Math.ceil(rowCount / pageSize) - 1);
    if (pageIndex <= lastPage) {
      correctionsRef.current.attempts = 0;
      return;
    }
    if (correctionsRef.current.attempts >= 2) {
      setBlocked(`${context}:${pageIndex}`);
      return;
    }
    correctionsRef.current.attempts += 1;
    correctionsRef.current.expectedPage = lastPage;
    setParams(
      (old) => {
        const result = new URLSearchParams(old);
        result.set(pageKey, String(lastPage + 1));
        return result;
      },
      { replace: true },
    );
  }, [rowCount, pageSize, pageIndex, setParams, active, context, pageKey]);
  return {
    error:
      blocked === `${context}:${pageIndex}`
        ? new ListRecoveryError(t('listFeedback.listChanged'))
        : undefined,
    paginationState,
    onPaginationChange,
    sortingState,
    onSortingChange,
    // Spread into DataTable, this limits its headers and sort menu to the columns the URL accepts.
    sortableColumns: sortColumns,
    pageSizeOptions,
  };
}
