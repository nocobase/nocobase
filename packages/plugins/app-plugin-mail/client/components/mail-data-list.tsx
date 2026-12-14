import { useTranslation } from '@nocobase/i18n/client';
import type { MouseEvent, ReactElement, ReactNode } from 'react';

import { cn } from '../lib/utils.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';
import { Checkbox } from './ui/checkbox.js';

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
 * every column with its heading as the label; a column without a heading, such as the actions, closes the card.
 */
export function MailDataList<T>({
  columns,
  rows,
  rowKey,
  slot,
  loading = false,
  empty,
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
  /** The first page is loading: say so instead of "Nothing to show". Later pages keep their rows, dimmed. */
  readonly loading?: boolean;
  readonly empty?: ReactNode;
  readonly className?: string;
  readonly tableClassName?: string;
  /** Makes each row and card open on a click outside its own buttons, links and checkboxes. */
  readonly onRowClick?: (row: T) => void;
  readonly rowClassName?: (row: T) => string | false | undefined;
  readonly selection?: MailDataListSelection<T>;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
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
  const clickable = onRowClick
    ? 'cursor-pointer transition-colors hover:bg-muted/40'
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
  const placeholder = loading
    ? t('pages.loading', { defaultValue: 'Loading…' })
    : (empty ?? t('pages.empty', { defaultValue: 'Nothing to show.' }));
  return (
    <div
      aria-busy={loading || undefined}
      className={cn(
        'overflow-hidden rounded-xl border transition-opacity',
        loading && rows.length > 0 && 'opacity-60',
        className,
      )}
    >
      <table
        className={cn(
          'hidden w-full text-left text-sm md:table',
          tableClassName,
        )}
      >
        <thead className='border-b bg-muted/40 text-xs text-muted-foreground'>
          <tr>
            {selection ? (
              <th className='w-10 px-4 py-3'>
                <Checkbox
                  aria-label={selection.selectAllLabel}
                  checked={selection.allSelected}
                  indeterminate={
                    !selection.allSelected && selection.someSelected
                  }
                  onCheckedChange={selection.onSelectAll}
                />
              </th>
            ) : null}
            {columns.map((column) => (
              <th
                className={cn('px-4 py-3 font-medium', column.className)}
                key={column.key}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className='divide-y'>
          {rows.length ? (
            rows.map((row) => (
              <tr
                className={cn('align-top', clickable, rowClassName?.(row))}
                data-slot={slot}
                key={rowKey(row)}
                onClick={rowClick?.(row)}
              >
                {selection ? (
                  <td className='px-4 py-3'>{rowCheckbox(row)}</td>
                ) : null}
                {columns.map((column) => (
                  <td
                    className={cn('px-4 py-3', column.className)}
                    key={column.key}
                  >
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            ))
          ) : (
            <tr>
              <td
                className='px-4 py-10 text-center text-muted-foreground'
                colSpan={columnCount}
              >
                {placeholder}
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <ul className='divide-y md:hidden'>
        {rows.length ? (
          rows.map((row) => (
            <li
              className={cn(
                'flex gap-3 p-4 text-sm',
                clickable,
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
                      className='grid grid-cols-[7rem_1fr] items-start gap-3'
                      key={column.key}
                    >
                      <span className='text-xs text-muted-foreground'>
                        {column.header}
                      </span>
                      <span className='min-w-0 break-words'>
                        {column.cell(row)}
                      </span>
                    </div>
                  ) : (
                    <div className='flex justify-end' key={column.key}>
                      {column.cell(row)}
                    </div>
                  ),
                )}
              </div>
            </li>
          ))
        ) : (
          <li className='px-4 py-10 text-center text-sm text-muted-foreground'>
            {placeholder}
          </li>
        )}
      </ul>
    </div>
  );
}
