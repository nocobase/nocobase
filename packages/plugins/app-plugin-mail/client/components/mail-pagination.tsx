import { useTranslation } from '@nocobase/i18n/client';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
} from 'lucide-react';
import type { ReactElement } from 'react';

import { MAIL_PLUGIN_NS } from '../namespace.js';
import { MailSelect } from './mail-select.js';
import { Button } from './ui/button.js';

export const MAIL_PAGE_SIZE = 20;
const MAIL_PAGE_SIZES: readonly number[] = [20, 50, 100];

/**
 * Pagination under a list, as under the application's data tables: the total on the left; rows per page, the page and
 * the first, previous, next and last page on the right. When every row fits on one page only the total and rows per
 * page remain, so a larger page size can be changed back; nothing is shown when no page size could split the rows.
 */
export function MailPagination({
  page,
  pageSize,
  pageSizes = MAIL_PAGE_SIZES,
  total,
  hasNext,
  maxPage,
  disabled,
  onPageChange,
  onPageSizeChange,
}: {
  /** From 1. */
  readonly page: number;
  readonly pageSize: number;
  readonly pageSizes?: readonly number[];
  readonly total?: number;
  readonly hasNext: boolean;
  /**
   * The furthest page that can be opened now, for a list paged by token whose pages are reached one after another:
   * such a list offers only the previous and the next page.
   */
  readonly maxPage?: number;
  readonly disabled?: boolean;
  readonly onPageChange: (page: number) => void;
  readonly onPageSizeChange: (pageSize: number) => void;
}): ReactElement | null {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const byToken = maxPage !== undefined;
  const pageCount =
    total === undefined ? undefined : Math.max(1, Math.ceil(total / pageSize));
  const sizes = pageSizes.includes(pageSize)
    ? pageSizes
    : [...pageSizes, pageSize].sort((a, b) => a - b);
  const singlePage = page <= 1 && !hasNext && (pageCount ?? 1) <= 1;
  if (total === 0 || (singlePage && (total ?? 0) <= sizes[0])) return null;
  const atEnd =
    byToken || pageCount === undefined ? !hasNext : page >= pageCount;
  return (
    <nav
      aria-label={t('pagination.label', { defaultValue: 'Pagination' })}
      className='flex shrink-0 flex-wrap items-center justify-between gap-4 px-2 text-sm in-data-[slot=card]:border-t in-data-[slot=card]:p-3'
    >
      <span className='text-muted-foreground tabular-nums' role='status'>
        {total === undefined
          ? null
          : t('pagination.total', {
              count: total,
              defaultValue: '{{count}} records',
            })}
      </span>
      <div className='flex min-w-0 flex-wrap items-center justify-end gap-x-6 gap-y-3 lg:gap-x-8'>
        <div className='flex shrink-0 items-center gap-2'>
          <span className='font-medium whitespace-nowrap'>
            {t('pagination.pageSize', { defaultValue: 'Rows per page' })}
          </span>
          <MailSelect
            aria-label={t('pagination.pageSize', {
              defaultValue: 'Rows per page',
            })}
            className='w-18'
            disabled={disabled}
            onValueChange={(next) => onPageSizeChange(Number(next))}
            options={sizes.map((size) => ({
              value: String(size),
              label: String(size),
            }))}
            size='sm'
            value={String(pageSize)}
          />
        </div>
        {singlePage ? null : (
          <>
            <span className='shrink-0 font-medium whitespace-nowrap tabular-nums'>
              {pageCount === undefined
                ? t('pagination.selectPage', {
                    defaultValue: 'Page {{page}}',
                    page,
                  })
                : t('pagination.pageOf', {
                    defaultValue: 'Page {{page}} of {{pageCount}}',
                    page,
                    pageCount,
                  })}
            </span>
            <div className='flex shrink-0 items-center gap-2'>
              {byToken ? null : (
                <Button
                  aria-label={t('pagination.firstPage', {
                    defaultValue: 'First page',
                  })}
                  className='hidden lg:flex'
                  disabled={disabled || page <= 1}
                  onClick={() => onPageChange(1)}
                  size='icon-sm'
                  variant='outline'
                >
                  <ChevronsLeftIcon aria-hidden='true' />
                </Button>
              )}
              <Button
                aria-label={t('workspace.previousPage', {
                  defaultValue: 'Previous page',
                })}
                disabled={disabled || page <= 1}
                onClick={() => onPageChange(page - 1)}
                size='icon-sm'
                variant='outline'
              >
                <ChevronLeftIcon aria-hidden='true' />
              </Button>
              <Button
                aria-label={t('workspace.nextPage', {
                  defaultValue: 'Next page',
                })}
                disabled={disabled || atEnd}
                onClick={() => onPageChange(page + 1)}
                size='icon-sm'
                variant='outline'
              >
                <ChevronRightIcon aria-hidden='true' />
              </Button>
              {byToken || pageCount === undefined ? null : (
                <Button
                  aria-label={t('pagination.lastPage', {
                    defaultValue: 'Last page',
                  })}
                  className='hidden lg:flex'
                  disabled={disabled || atEnd}
                  onClick={() => onPageChange(pageCount)}
                  size='icon-sm'
                  variant='outline'
                >
                  <ChevronsRightIcon aria-hidden='true' />
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </nav>
  );
}
