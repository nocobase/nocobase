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

const PAGE_SIZES: readonly number[] = [10, 20, 50, 100];

/**
 * Page-numbered pagination under a data table: the total on the left; rows per page, the page out of the page count
 * and the first, previous, next and last page on the right. When every row fits on one page only the total and rows
 * per page remain, so a larger page size can be changed back; nothing is shown when no page size could split the rows.
 */
export function MailTablePagination({
  page,
  pageSize,
  total,
  disabled,
  onPageChange,
  onPageSizeChange,
}: {
  /** From 1. */
  readonly page: number;
  readonly pageSize: number;
  readonly total: number;
  readonly disabled?: boolean;
  readonly onPageChange: (page: number) => void;
  readonly onPageSizeChange: (pageSize: number) => void;
}): ReactElement | null {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const sizes = PAGE_SIZES.includes(pageSize)
    ? PAGE_SIZES
    : [...PAGE_SIZES, pageSize].sort((a, b) => a - b);
  const singlePage = pageCount <= 1 && page <= 1;
  if (singlePage && total <= sizes[0]) return null;
  const go = (next: number) => {
    if (!disabled && next !== page) onPageChange(next);
  };
  return (
    <nav
      aria-label={t('pagination.label', { defaultValue: 'Pagination' })}
      className='flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-sm'
    >
      <span className='text-muted-foreground tabular-nums' role='status'>
        {t('pagination.total', {
          count: total,
          defaultValue: '{{count}} records',
        })}
      </span>
      <div className='flex flex-wrap items-center gap-x-6 gap-y-3'>
        <label className='flex items-center gap-2'>
          <span className='whitespace-nowrap text-muted-foreground'>
            {t('pagination.pageSize', { defaultValue: 'Rows per page' })}
          </span>
          <MailSelect
            aria-label={t('pagination.pageSize', {
              defaultValue: 'Rows per page',
            })}
            className='w-20'
            disabled={disabled}
            onValueChange={(next) => onPageSizeChange(Number(next))}
            size='sm'
            options={sizes.map((size) => ({
              value: String(size),
              label: String(size),
            }))}
            value={String(pageSize)}
          />
        </label>
        {singlePage ? null : (
          <>
            <span className='whitespace-nowrap tabular-nums'>
              {t('pagination.pageOf', {
                defaultValue: 'Page {{page}} of {{pageCount}}',
                page,
                pageCount,
              })}
            </span>
            <div className='flex items-center gap-2'>
              <Button
                aria-label={t('pagination.firstPage', {
                  defaultValue: 'First page',
                })}
                disabled={disabled || page <= 1}
                onClick={() => go(1)}
                size='icon-sm'
                variant='outline'
              >
                <ChevronsLeftIcon aria-hidden='true' />
              </Button>
              <Button
                aria-label={t('workspace.previousPage', {
                  defaultValue: 'Previous page',
                })}
                disabled={disabled || page <= 1}
                onClick={() => go(page - 1)}
                size='icon-sm'
                variant='outline'
              >
                <ChevronLeftIcon aria-hidden='true' />
              </Button>
              <Button
                aria-label={t('workspace.nextPage', {
                  defaultValue: 'Next page',
                })}
                disabled={disabled || page >= pageCount}
                onClick={() => go(page + 1)}
                size='icon-sm'
                variant='outline'
              >
                <ChevronRightIcon aria-hidden='true' />
              </Button>
              <Button
                aria-label={t('pagination.lastPage', {
                  defaultValue: 'Last page',
                })}
                disabled={disabled || page >= pageCount}
                onClick={() => go(pageCount)}
                size='icon-sm'
                variant='outline'
              >
                <ChevronsRightIcon aria-hidden='true' />
              </Button>
            </div>
          </>
        )}
      </div>
    </nav>
  );
}
