import { useTranslation } from '@nocobase/i18n/client';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
} from 'lucide-react';
import type { ReactElement } from 'react';

import { useIsMobile } from '../hooks/use-mobile.js';
import { PAGE_SIZES } from '../lib/pagination.js';
import { DEPARTMENT_NAMESPACE } from '../namespace.js';
import { Button } from './ui/button.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select.js';

/**
 * The footer of a list: the total, the page size, the page and the page buttons; on a phone "N items · Previous / X/Y / Next".
 * `unit` names what is counted ("people" or "jobTitles").
 */
export function Pager({
  total,
  page,
  pageSize,
  onPage,
  onPageSize,
  unit,
}: {
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
  readonly onPage: (page: number) => void;
  readonly onPageSize: (pageSize: number) => void;
  readonly unit: 'people' | 'jobTitles';
}): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const mobile = useIsMobile();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const totalText = t(`pager.total.${unit}`, { count: total });
  if (mobile)
    return (
      <div className='flex items-center justify-between gap-2 px-4 py-3 text-sm'>
        <span className='text-muted-foreground'>{totalText}</span>
        <div className='flex items-center gap-1'>
          <Button
            variant='outline'
            size='sm'
            className='h-11 px-3'
            disabled={page <= 1}
            onClick={() => onPage(page - 1)}
          >
            {t('pager.previous')}
          </Button>
          <span className='min-w-12 text-center tabular-nums'>
            {page}/{pages}
          </span>
          <Button
            variant='outline'
            size='sm'
            className='h-11 px-3'
            disabled={page >= pages}
            onClick={() => onPage(page + 1)}
          >
            {t('pager.next')}
          </Button>
        </div>
      </div>
    );
  // The Users list's footer, outside the table's frame: the total on the left; rows per page, "Page X of Y" and the
  // first, previous, next and last buttons on the right.
  const pageButton = (
    label: string,
    target: number,
    disabled: boolean,
    icon: ReactElement,
  ) => (
    <Button
      variant='outline'
      size='icon-sm'
      aria-label={label}
      disabled={disabled}
      onClick={() => onPage(target)}
    >
      {icon}
    </Button>
  );
  return (
    <div className='flex flex-wrap items-center justify-between gap-4 px-2 text-sm'>
      <span className='grow text-muted-foreground'>{totalText}</span>
      <div className='flex flex-wrap items-center justify-end gap-x-6 gap-y-3 lg:gap-x-8'>
        <div className='flex shrink-0 items-center gap-2'>
          <span className='font-medium whitespace-nowrap'>
            {t('pager.pageSize')}
          </span>
          {/* The same menu as the Users list: the current size checked, the others listed above the trigger. */}
          <Select
            value={String(pageSize)}
            onValueChange={(value) => {
              if (value) onPageSize(Number(value));
            }}
          >
            <SelectTrigger
              size='sm'
              className='w-[70px] shrink-0'
              aria-label={t('pager.pageSize')}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent side='top' className='w-auto min-w-(--anchor-width)'>
              {PAGE_SIZES.map((size) => (
                <SelectItem key={size} value={String(size)}>
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <span className='font-medium whitespace-nowrap tabular-nums'>
          {t('pager.pageOf', { page, pages })}
        </span>
        <nav aria-label={t('pager.pages')} className='flex items-center gap-2'>
          {pageButton(t('pager.first'), 1, page <= 1, <ChevronsLeftIcon />)}
          {pageButton(
            t('pager.previous'),
            page - 1,
            page <= 1,
            <ChevronLeftIcon />,
          )}
          {pageButton(
            t('pager.next'),
            page + 1,
            page >= pages,
            <ChevronRightIcon />,
          )}
          {pageButton(
            t('pager.last'),
            pages,
            page >= pages,
            <ChevronsRightIcon />,
          )}
        </nav>
      </div>
    </div>
  );
}
