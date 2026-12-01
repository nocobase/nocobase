import { useTranslation } from '@nocobase/i18n/client';
import {
  type Column,
  type ColumnDef,
  type ColumnFiltersState,
  type Row,
  type RowSelectionState,
  type SortingState,
  type Table as TableInstance,
  type VisibilityState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import {
  type ReactElement,
  type ReactNode,
  useCallback,
  useState,
  useSyncExternalStore,
} from 'react';

import { DataTablePagination } from './data-table-pagination.js';
import { DataTableSortMenu } from './data-table-sort-menu.js';
import { DataTableVirtual } from './data-table-virtual.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './ui/table.js';
import { cn } from 'cn';

declare module '@tanstack/react-table' {
  // Column sizing without a second table API: a column may give its header and cells
  // a class, such as a fixed width or a capped, truncating title.
  interface ColumnMeta<TData, TValue> {
    readonly className?: string;
  }
}

export interface DataTableProps<TData, TValue = unknown> {
  readonly columns: ColumnDef<TData, TValue>[];
  readonly data: TData[];
  readonly className?: string;
  /**
   * Rendered above the table and handed the table instance, so filters and
   * `DataTableViewOptions` can read and drive its state.
   */
  readonly toolbar?: (table: TableInstance<TData>) => ReactNode;
  /** Shown in place of the body when no row survives filtering. */
  readonly emptyMessage?: ReactNode;
  /** Set to `false` to render every row and hide the pagination footer. */
  readonly pagination?: boolean;
  readonly pageSize?: number;
  readonly pageSizeOptions?: readonly number[];
  /** Set to `false` to hide the "n of m row(s) selected" summary, for tables without row selection. */
  readonly showSelectedCount?: boolean;
  readonly getRowId?: (
    row: TData,
    index: number,
    parent?: Row<TData>,
  ) => string;
  readonly onRowClick?: (row: Row<TData>) => void;
  /**
   * With `pagination={false}`, past this many rows the body is virtualized (`react-virtuoso`), rendering only the
   * rows on screen. The issue list sets 200.
   */
  readonly virtualizeAfter?: number;
  /**
   * Fill the parent's height (a flex column): the body scrolls inside the frame under a sticky header row, so the
   * page itself does not scroll. The parent must give the table a bounded height.
   */
  readonly fillHeight?: boolean;
  /**
   * Renders one row as a compact card. When given, screens narrower than the `md` breakpoint (768px) show the rows as
   * a list of these cards instead of a table that scrolls sideways, keeping the same filtering, sorting and pagination.
   * Cards have no column headers: pass `getColumnLabel` for the phone "Sort" menu. A card opens its record through its
   * own link or button; `onRowClick` applies to table rows only.
   *
   * The second argument holds the row's actions: the cell of the `actionsColumnId` column, the same menu the desktop
   * row shows. Place `card.actions` where the card's layout wants it; a card that does not read it gets it in its
   * top-right corner, so a card never silently drops the row's actions.
   */
  readonly renderCard?: (
    row: Row<TData>,
    card: DataTableCardParts,
  ) => ReactNode;
  /**
   * The id of the row actions column, `'actions'` by default, whose cell each phone card shows as well (see
   * `renderCard`). `null` leaves the cards without it.
   */
  readonly actionsColumnId?: string | null;
  /**
   * The translated label of a sortable column, as its header shows it. With it and `renderCard`, phones get an icon
   * "Sort" menu at the end of the toolbar row (`DataTableSortMenu`), driving the same sorting state as the desktop
   * headers; do not render another one in `toolbar`.
   */
  readonly getColumnLabel?: (column: Column<TData, unknown>) => ReactNode;
}

export interface DataTableCardParts {
  /** The row's actions cell, or `null` when the table has no visible actions column. */
  readonly actions: ReactNode;
}

/** Below the `md` breakpoint, the width the application's sidebar also switches at. */
const PHONE_QUERY = '(max-width: 767px)';

function phoneMedia(): MediaQueryList | undefined {
  return typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function'
    ? window.matchMedia(PHONE_QUERY)
    : undefined;
}

/** Whether the viewport is phone-sized, read on the first render so a phone never flashes the table. */
function useIsPhone(enabled: boolean): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const media = enabled ? phoneMedia() : undefined;
      if (typeof media?.addEventListener !== 'function') return () => {};
      media.addEventListener('change', onChange);
      return () => media.removeEventListener('change', onChange);
    },
    [enabled],
  );
  return useSyncExternalStore(
    subscribe,
    () => enabled && phoneMedia()?.matches === true,
    () => false,
  );
}

/**
 * A table driven by TanStack Table with client-side sorting, filtering, column
 * visibility, row selection and pagination, composed from the shadcn `Table`
 * primitive the way the shadcn Data Table guide describes.
 *
 * Column definitions decide what each feature does: sort through
 * `DataTableColumnHeader`, filter from the `toolbar` with
 * `table.getColumn(id)?.setFilterValue(...)`, and select rows with a display
 * column that renders a `Checkbox`.
 */
export function DataTable<TData, TValue = unknown>({
  columns,
  data,
  className,
  toolbar,
  emptyMessage,
  pagination = true,
  pageSize = 10,
  pageSizeOptions,
  showSelectedCount = true,
  getRowId,
  onRowClick,
  virtualizeAfter,
  fillHeight = false,
  renderCard,
  actionsColumnId = 'actions',
  getColumnLabel,
}: DataTableProps<TData, TValue>): ReactElement {
  const { t } = useTranslation();
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  // TanStack Table hands back one mutable instance that the React Compiler
  // cannot memoize, so it skips compiling this component; the table is still
  // correct without it.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns,
    getRowId,
    state: { sorting, columnFilters, columnVisibility, rowSelection },
    initialState: { pagination: { pageSize } },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    ...(pagination ? { getPaginationRowModel: getPaginationRowModel() } : {}),
  });

  const rows = table.getRowModel().rows;
  const cards = useIsPhone(renderCard !== undefined) ? renderCard : undefined;
  const phoneSort =
    cards && getColumnLabel !== undefined ? getColumnLabel : undefined;
  const virtualized =
    !cards &&
    !pagination &&
    virtualizeAfter !== undefined &&
    rows.length > virtualizeAfter;

  return (
    <div
      className={cn(
        'flex flex-col gap-4',
        fillHeight && 'min-h-0 flex-1',
        className,
      )}
    >
      {toolbar || phoneSort ? (
        <div data-slot='data-table-toolbar' className='flex items-center gap-2'>
          {toolbar?.(table)}
          {phoneSort ? (
            <DataTableSortMenu
              table={table}
              compact
              getColumnLabel={phoneSort}
            />
          ) : null}
        </div>
      ) : null}
      {cards ? (
        rows.length > 0 ? (
          <ul data-slot='data-table-cards' className='flex flex-col gap-2'>
            {rows.map((row) => (
              <DataTableCard
                key={row.id}
                row={row}
                render={cards}
                actionsColumnId={actionsColumnId}
              />
            ))}
          </ul>
        ) : (
          <div className='flex h-24 items-center justify-center rounded-lg border bg-card px-4 text-center text-sm text-muted-foreground'>
            {emptyMessage ??
              t('dataTable.noResults', { defaultValue: 'No results.' })}
          </div>
        )
      ) : virtualized ? (
        <div
          className={cn(
            'rounded-lg border bg-card',
            fillHeight && 'min-h-0 flex-1 overflow-auto',
          )}
        >
          <DataTableVirtual table={table} onRowClick={onRowClick} />
        </div>
      ) : (
        // One table density for the whole application: a card-coloured frame, a quiet
        // 36px header row and 40px body rows.
        <div
          className={cn(
            'overflow-hidden rounded-lg border bg-card',
            // The primitive's own overflow container becomes the scroller, so the sticky header stays in view.
            fillHeight &&
              'min-h-0 flex-1 [&_[data-slot=table-container]]:h-full [&_[data-slot=table-container]]:overflow-auto',
          )}
        >
          <Table>
            <TableHeader
              className={
                fillHeight ? 'sticky top-0 z-10 bg-muted shadow-2xs' : undefined
              }
            >
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow
                  key={headerGroup.id}
                  className='bg-muted/40 hover:bg-muted/40'
                >
                  {headerGroup.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      colSpan={header.colSpan}
                      className={cn(
                        'px-3 text-muted-foreground',
                        header.column.columnDef.meta?.className,
                      )}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {rows.length > 0 ? (
                rows.map((row) => (
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() ? 'selected' : undefined}
                    className={onRowClick ? 'cursor-pointer' : undefined}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell
                        key={cell.id}
                        className={cn(
                          'px-3',
                          cell.column.columnDef.meta?.className,
                        )}
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className='h-24 text-center text-muted-foreground'
                  >
                    {emptyMessage ??
                      t('dataTable.noResults', { defaultValue: 'No results.' })}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}
      {pagination ? (
        <DataTablePagination
          table={table}
          pageSizeOptions={pageSizeOptions}
          showSelectedCount={showSelectedCount}
        />
      ) : null}
    </div>
  );
}

/**
 * One phone card: the host's `renderCard` and the row's actions cell. Actions the card does not place itself go to its
 * top-right corner, with room kept for them so they never cover its text.
 */
function DataTableCard<TData>({
  row,
  render,
  actionsColumnId,
}: {
  readonly row: Row<TData>;
  readonly render: NonNullable<DataTableProps<TData>['renderCard']>;
  readonly actionsColumnId: string | null;
}): ReactElement {
  const cell =
    actionsColumnId === null
      ? undefined
      : row
          .getVisibleCells()
          .find((candidate) => candidate.column.id === actionsColumnId);
  // Phone tap targets are at least 32px, even when the row's cell uses a smaller icon button.
  const actions = cell ? (
    <div
      data-slot='data-table-card-actions'
      className='flex shrink-0 items-center gap-1 [&_a]:min-h-8 [&_button]:min-h-8 [&_button]:min-w-8'
    >
      {flexRender(cell.column.columnDef.cell, cell.getContext())}
    </div>
  ) : null;
  let placed = actions === null;
  const content = render(row, {
    get actions() {
      placed = true;
      return actions;
    },
  });
  return (
    <li
      data-slot='data-table-card'
      data-state={row.getIsSelected() ? 'selected' : undefined}
      className={placed ? undefined : 'relative [&>*:first-child]:pr-14'}
    >
      {content}
      {placed ? null : <div className='absolute top-2 right-2'>{actions}</div>}
    </li>
  );
}
