import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement, ReactNode } from 'react';

import { cn } from '../lib/utils.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';

/** One column of a `MailDataList`. */
export interface MailDataListColumn<T> {
  readonly key: string;
  /** The column heading, and the label of the value on a phone; empty for an actions column. */
  readonly header: ReactNode;
  readonly cell: (row: T) => ReactNode;
  readonly className?: string;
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
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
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
      <table className='hidden w-full text-left text-sm md:table'>
        <thead className='border-b bg-muted/40 text-xs text-muted-foreground'>
          <tr>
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
              <tr className='align-top' data-slot={slot} key={rowKey(row)}>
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
                colSpan={columns.length}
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
              className='grid gap-2 p-4 text-sm'
              data-slot={slot ? `${slot}-card` : undefined}
              key={rowKey(row)}
            >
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
