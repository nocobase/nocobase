import { ListError, type ListPlaceholderDensity } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import type { MouseEvent, ReactElement, ReactNode } from 'react';

import { cn } from '../lib/utils.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';
import { Checkbox } from './ui/checkbox.js';
import { Skeleton } from './ui/skeleton.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './ui/table.js';

/** One column of a `MailDataList`. */
export interface MailDataListColumn<T> {
  readonly key: string;
  /** The column heading, and the label of the value on a phone; empty for an actions column. */
  readonly header: ReactNode;
  readonly cell: (row: T) => ReactNode;
  readonly className?: string;
}

/** A checkbox on each row and, in the table heading, one for every row shown. */
export interface MailDataListSelection<T> {
  readonly isSelected: (row: T) => boolean;
  readonly onSelectedChange: (row: T, selected: boolean) => void;
  /** Names a row's checkbox. */
  readonly rowLabel: (row: T) => string;
  readonly allSelected: boolean;
  readonly someSelected: boolean;
  readonly onSelectAll: (selected: boolean) => void;
  readonly selectAllLabel: string;
}

/**
 * Rows as a table on a wide screen and as one card per row on a phone, so nothing scrolls sideways. Each card shows
 * every column that has a value, with its heading as the label; a column without a heading, such as the actions, closes
 * the card.
 */
export function MailDataList<T>({
  columns,
  rows,
  rowKey,
  slot,
  loading = false,
  empty,
  error,
  onRetry,
  density,
  className,
  tableClassName,
  onRowClick,
  rowClassName,
  selection,
}: {
  readonly columns: readonly MailDataListColumn<T>[];
  readonly rows: readonly T[];
  readonly rowKey: (row: T) => string;
  /** `data-slot` of each row and card, for tests and styling. */
  readonly slot?: string;
  /** The first page is loading: placeholders instead of `empty`. Later pages keep their rows, dimmed. */
  readonly loading?: boolean;
  /**
   * Stands in for the whole list, its frame and headings included, once it has loaded without a row: `ListEmpty` when
   * nothing exists, `ListNoResults` when the current conditions match nothing.
   */
  readonly empty: ReactElement;
  /** Why the rows could not be read: it replaces the whole list too, with a retry. */
  readonly error?: string;
  readonly onRetry?: () => void;
  /** The room `error` takes: `inline` inside a card. */
  readonly density?: ListPlaceholderDensity;
  readonly className?: string;
  readonly tableClassName?: string;
  /** Makes each row and card open on a click outside its own buttons, links and checkboxes. */
  readonly onRowClick?: (row: T) => void;
  readonly rowClassName?: (row: T) => string | false | undefined;
  readonly selection?: MailDataListSelection<T>;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  if (error)
    return (
      <ListError
        density={density}
        description={error}
        onRetry={onRetry}
        retrying={loading}
      />
    );
  if (rows.length === 0 && !loading) return empty;
  const rowClick = onRowClick
    ? (row: T) => (event: MouseEvent<HTMLElement>) => {
        if (
          event.target instanceof Element &&
          event.target.closest('[data-slot="checkbox"], button, a, label')
        )
          return;
        onRowClick(row);
      }
    : undefined;
  const rowCheckbox = (row: T, className?: string): ReactNode =>
    selection ? (
      <Checkbox
        aria-label={selection.rowLabel(row)}
        checked={selection.isSelected(row)}
        className={className}
        onCheckedChange={(checked) => selection.onSelectedChange(row, checked)}
      />
    ) : null;
  const columnCount = columns.length + (selection ? 1 : 0);
  const placeholder = (
    <div
      aria-label={t('pages.loading', { defaultValue: 'Loading…' })}
      className='grid gap-4 px-3 py-4'
      role='status'
    >
      {['w-2/3', 'w-1/2', 'w-3/5'].map((width) => (
        <Skeleton className={cn('h-4', width)} key={width} />
      ))}
    </div>
  );
  return (
    <div
      aria-busy={loading || undefined}
      className={cn(
        'overflow-hidden rounded-lg border transition-opacity',
        loading && rows.length > 0 && 'opacity-60',
        className,
      )}
    >
      <div className='hidden md:block'>
        <Table className={tableClassName}>
          <TableHeader>
            <TableRow>
              {selection ? (
                <TableHead className='w-10'>
                  <Checkbox
                    aria-label={selection.selectAllLabel}
                    checked={selection.allSelected}
                    indeterminate={
                      !selection.allSelected && selection.someSelected
                    }
                    onCheckedChange={selection.onSelectAll}
                  />
                </TableHead>
              ) : null}
              {columns.map((column) => (
                <TableHead className={column.className} key={column.key}>
                  {column.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length ? (
              rows.map((row) => (
                <TableRow
                  className={cn(
                    onRowClick && 'cursor-pointer',
                    rowClassName?.(row),
                  )}
                  {...(slot ? { 'data-slot': slot } : {})}
                  data-state={
                    selection?.isSelected(row) ? 'selected' : undefined
                  }
                  key={rowKey(row)}
                  onClick={rowClick?.(row)}
                >
                  {selection ? <TableCell>{rowCheckbox(row)}</TableCell> : null}
                  {columns.map((column) => (
                    <TableCell
                      // Long values wrap, so the table never scrolls sideways for them.
                      className={cn('whitespace-normal', column.className)}
                      key={column.key}
                    >
                      {column.cell(row)}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow className='hover:bg-transparent'>
                <TableCell className='p-0' colSpan={columnCount}>
                  {placeholder}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <ul className='divide-y md:hidden'>
        {rows.length ? (
          rows.map((row) => (
            <li
              className={cn(
                'flex gap-3 p-4 text-sm',
                onRowClick &&
                  'cursor-pointer transition-colors hover:bg-muted/50',
                rowClassName?.(row),
              )}
              data-slot={slot ? `${slot}-card` : undefined}
              key={rowKey(row)}
              onClick={rowClick?.(row)}
            >
              {rowCheckbox(row, 'mt-0.5')}
              <div className='grid min-w-0 flex-1 gap-2'>
                {columns.map((column) =>
                  column.header ? (
                    <div
                      // A value that renders nothing, such as the reason of a run that did not fail, takes no line.
                      className='grid grid-cols-[7rem_1fr] items-start gap-3 has-[>:last-child:empty]:hidden'
                      key={column.key}
                    >
                      <span className='text-xs leading-5 text-muted-foreground'>
                        {column.header}
                      </span>
                      <span className='min-w-0 break-words'>
                        {column.cell(row)}
                      </span>
                    </div>
                  ) : (
                    <div
                      className='flex justify-end empty:hidden'
                      key={column.key}
                    >
                      {column.cell(row)}
                    </div>
                  ),
                )}
              </div>
            </li>
          ))
        ) : (
          <li>{placeholder}</li>
        )}
      </ul>
    </div>
  );
}
