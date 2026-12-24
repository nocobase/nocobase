import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type PaginationState,
  type Row,
  type TableOptions,
} from '@tanstack/react-table';
import { cn } from 'cn';
import type { ReactElement, ReactNode } from 'react';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui/table.js';
import { DataTablePagination } from './pagination.js';

export interface DataTableProps<TData> {
  readonly columns: ColumnDef<TData, unknown>[];
  readonly data: readonly TData[];
  /** The server's page: its index and size, and every matching row's count. */
  readonly pagination: PaginationState;
  readonly onPaginationChange: (pagination: PaginationState) => void;
  readonly rowCount: number;
  readonly pageSizeOptions?: readonly number[];
  /** Left of the pagination controls, such as "23 in total". */
  readonly summary?: ReactNode;
  /** A request for this page is in flight: the rows stay, dimmed, and the controls wait. */
  readonly loading?: boolean;
  /** Shown instead of the table when there is no row. */
  readonly empty?: ReactNode;
  readonly getRowId: (row: TData) => string;
  /** Opens the row; the whole row is clickable, and its first cell's button reaches it from the keyboard. */
  readonly onRowClick?: (row: Row<TData>) => void;
  readonly selectedRowId?: string | null;
  /** Classes of a column's header and cells by column id, such as right alignment for numbers. */
  readonly columnClassName?: Readonly<Record<string, string>>;
  /** Classes of every column header, such as a larger text size than the compact default. */
  readonly headerClassName?: string;
  /** Dynamic data or callbacks read by stable module-level column renderers via `table.options.meta`. */
  readonly meta?: TableOptions<TData>['meta'];
  readonly className?: string;
}

/**
 * A server-paged table: the rows of the current page, a page number and size the host keeps, and the total. Every
 * page change asks the host to load that page; nothing is cached between pages.
 */
export function DataTable<TData>({
  columns,
  data,
  pagination,
  onPaginationChange,
  rowCount,
  pageSizeOptions,
  summary,
  loading = false,
  empty,
  getRowId,
  onRowClick,
  selectedRowId,
  columnClassName = {},
  headerClassName,
  meta,
  className,
}: DataTableProps<TData>): ReactElement {
  // TanStack Table returns functions React Compiler cannot memoize, so it skips compiling this component; the table is
  // still correct without it.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: data as TData[],
    columns,
    meta,
    getRowId: (row) => getRowId(row),
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    rowCount,
    state: { pagination },
    onPaginationChange: (updater) =>
      onPaginationChange(
        typeof updater === 'function' ? updater(pagination) : updater,
      ),
  });
  const rows = table.getRowModel().rows;
  return (
    <div className={cn('min-w-0 space-y-3', className)}>
      {rows.length || !empty ? (
        <div
          aria-busy={loading || undefined}
          className={cn(
            'overflow-hidden rounded-lg border transition-opacity',
            loading && 'opacity-60',
          )}
        >
          <Table>
            <TableHeader className='bg-muted/40'>
              {table.getHeaderGroups().map((group) => (
                <TableRow key={group.id} className='hover:bg-transparent'>
                  {group.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      className={cn(
                        'h-9 px-3 text-xs font-medium text-muted-foreground',
                        headerClassName,
                        columnClassName[header.column.id],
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
              {rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.id === selectedRowId ? 'selected' : undefined}
                  className={onRowClick ? 'cursor-pointer' : undefined}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cn(
                        'px-3 py-2.5 whitespace-normal',
                        columnClassName[cell.column.id],
                      )}
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        empty
      )}
      {rowCount > 0 ? (
        <DataTablePagination
          table={table}
          pageSizeOptions={pageSizeOptions}
          showSelectedCount={false}
          disabled={loading}
          className='px-0'
        >
          {summary}
        </DataTablePagination>
      ) : null}
    </div>
  );
}
