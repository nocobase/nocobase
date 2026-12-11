/**
 * Paging a list the page already holds in full: the settings lists (model services, runtimes, skills) are read whole,
 * then searched, filtered and shown a page at a time in the browser.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import { Button } from './ui/button.js';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
} from './ui/pagination.js';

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

/** Previous and next under a paged list, with where it is; nothing when everything fits on one page. */
export function ListPagination<T>({
  page,
  label,
}: {
  readonly page: ClientPage<T>;
  /** What the list is, for the navigation's accessible name. */
  readonly label: string;
}): ReactElement | null {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  if (page.pages <= 1) return null;
  return (
    <div className='flex flex-wrap items-center justify-between gap-3 px-1'>
      <span className='text-sm text-muted-foreground tabular-nums'>
        {t('pagination.total', { count: page.total })}
      </span>
      <Pagination className='mx-0 w-auto' aria-label={label}>
        <PaginationContent className='gap-2'>
          <PaginationItem>
            <Button
              type='button'
              variant='outline'
              size='sm'
              disabled={page.page <= 1}
              onClick={() => page.setPage(page.page - 1)}
            >
              <ChevronLeftIcon data-icon='inline-start' />
              {t('pagination.previous')}
            </Button>
          </PaginationItem>
          <PaginationItem
            className='text-sm font-medium whitespace-nowrap tabular-nums'
            aria-current='page'
          >
            {t('pagination.page', { page: page.page, pages: page.pages })}
          </PaginationItem>
          <PaginationItem>
            <Button
              type='button'
              variant='outline'
              size='sm'
              disabled={page.page >= page.pages}
              onClick={() => page.setPage(page.page + 1)}
            >
              {t('pagination.next')}
              <ChevronRightIcon data-icon='inline-end' />
            </Button>
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
}
