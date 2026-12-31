import { useTranslation } from '@nocobase/i18n/client';
import { AUTHORIZATION_NAMESPACE } from '../../../shared.js';
import { FilterIcon } from 'lucide-react';
import {
  createContext,
  useContext,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import { Button } from '#components/ui/button';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '#components/ui/drawer';

/** Where `DataTable` renders its `filters`: inline on the toolbar row, or in the phone's filter sheet. */
const FilterPlacementContext = createContext<'inline' | 'sheet'>('inline');

export interface DataTableFilterProps {
  /** The filter's visible label in the phone sheet, such as "Status". */
  readonly label: ReactNode;
  /** The control, carrying its own accessible name for the inline row, where no label shows. */
  readonly children: ReactNode;
}

/**
 * One filter in `DataTable`'s `filters`. On the toolbar row from the `md` breakpoint up its control sits in a slot of 11rem
 * to 20rem (`w-full` controls fill it; a control with its own width, such as a `w-48` picker, keeps it);
 * on a phone the control sits in the bottom filter sheet at full width under its visible label. Only one of the two
 * is ever mounted, so a control may use fixed IDs.
 */
export function DataTableFilter({
  label,
  children,
}: DataTableFilterProps): ReactElement {
  const placement = useContext(FilterPlacementContext);
  // Inline, a filter takes a compact width of its own, so a control written `w-full` for a form or the sheet does not
  // take a whole row of the desktop toolbar.
  if (placement === 'inline')
    return (
      <div
        data-slot='data-table-filter'
        className='max-w-xs min-w-44 shrink-0 *:max-w-full'
      >
        {children}
      </div>
    );
  return (
    <div
      data-slot='data-table-filter'
      className='flex flex-col gap-2 [&>*:last-child]:w-full'
    >
      <span className='text-sm font-medium'>{label}</span>
      {children}
    </div>
  );
}

/** The desktop row of filters, beside the search box. */
export function DataTableInlineFilters({
  children,
}: {
  readonly children: ReactNode;
}): ReactElement {
  return (
    <FilterPlacementContext.Provider value='inline'>
      {children}
    </FilterPlacementContext.Provider>
  );
}

/**
 * The phone's filter entry (ui-rules.md T1.13): an outline icon "Filters" button on the search row, named and badged with
 * the number of applied filters, opening a bottom drawer with a drag handle, centered title, labeled filters, and a
 * persistent footer of "Clear filters" (resetting in place) and "Done" (dismissing). Each control writes the URL as
 * it changes, as on desktop, so there is no Apply button.
 */
export function DataTableFilterSheet({
  count,
  onClear,
  showClear,
  children,
}: {
  readonly count: number;
  readonly onClear?: () => void;
  readonly showClear?: boolean;
  readonly children: ReactNode;
}): ReactElement {
  const { t } = useTranslation(AUTHORIZATION_NAMESPACE);
  const [open, setOpen] = useState(false);
  const title = t('dataTable.filters', { defaultValue: 'Filters' });
  const hasClear = Boolean(onClear);
  const canClear = Boolean(onClear && (showClear ?? count > 0));
  return (
    <Drawer swipeDirection='down' open={open} onOpenChange={setOpen}>
      <DrawerTrigger
        render={
          <Button
            variant='outline'
            size='icon'
            className='relative shrink-0'
            aria-label={
              count > 0
                ? t('dataTable.filtersApplied', {
                    count,
                    defaultValue: 'Filters ({{count}})',
                  })
                : title
            }
          />
        }
      >
        <FilterIcon />
        {count > 0 ? (
          <span
            aria-hidden='true'
            className='absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground tabular-nums'
          >
            {count}
          </span>
        ) : null}
      </DrawerTrigger>
      <DrawerContent
        side='bottom'
        showCloseButton={false}
        className='max-h-[calc(100dvh-2rem)] gap-0 rounded-t-2xl'
      >
        <DrawerHeader className='items-center pt-3 pb-4 text-center'>
          <DrawerTitle className='font-heading text-base font-semibold text-foreground'>
            {title}
          </DrawerTitle>
        </DrawerHeader>
        <div className='flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-5'>
          <FilterPlacementContext.Provider value='sheet'>
            {children}
          </FilterPlacementContext.Provider>
        </div>
        <div
          className={
            hasClear
              ? 'grid shrink-0 grid-cols-2 gap-3 px-4 pt-2 pb-4'
              : 'flex shrink-0 px-4 pt-2 pb-4'
          }
        >
          {hasClear ? (
            <Button
              type='button'
              variant='outline'
              className='w-full'
              disabled={!canClear}
              onClick={() => onClear?.()}
            >
              {t('listFeedback.clear', { defaultValue: 'Clear filters' })}
            </Button>
          ) : null}
          <Button
            type='button'
            className='w-full'
            onClick={() => setOpen(false)}
          >
            {t('actions.done', { defaultValue: 'Done' })}
          </Button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
