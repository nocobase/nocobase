import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type Row,
} from '@tanstack/react-table';
import type { ReactElement, ReactNode } from 'react';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui/table.js';
import { useIsPhone } from '../use-is-phone.js';

export interface DataTableCardParts {
  /** The row's actions cell, or `null` when the table has no actions column. */
  readonly actions: ReactNode;
}

export interface DataTableProps<TData> {
  readonly columns: ColumnDef<TData>[];
  readonly data: readonly TData[];
  readonly getRowId: (row: TData) => string;
  /** Every row is rendered: the server pages these lists, and the page shows its own pager under the table. */
  readonly pagination: false;
  /** Below the `md` breakpoint, one row as a card; the card places `card.actions` itself. */
  readonly renderCard: (row: Row<TData>, card: DataTableCardParts) => ReactNode;
}

/**
 * The application's standard table, reduced to what the key lists use: they keep their own search, states and pager.
 * Every prop has the name and meaning it has on the application's `DataTable`, which an ejected page renders instead.
 */
export function DataTable<TData>({
  columns,
  data,
  getRowId,
  renderCard,
}: DataTableProps<TData>): ReactElement {
  const phone = useIsPhone();
  // TanStack Table returns functions React Compiler cannot memoize, so it skips compiling this component; the table is
  // still correct without it.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: data as TData[],
    columns,
    getRowId: (row) => getRowId(row),
    getCoreRowModel: getCoreRowModel(),
  });
  const { rows } = table.getRowModel();
  if (phone)
    return (
      <ul className='flex flex-col gap-2'>
        {rows.map((row) => {
          const actions = row
            .getVisibleCells()
            .find((cell) => cell.column.id === 'actions');
          return (
            <li key={row.id} data-slot='data-table-card'>
              {renderCard(row, {
                actions: actions
                  ? flexRender(
                      actions.column.columnDef.cell,
                      actions.getContext(),
                    )
                  : null,
              })}
            </li>
          );
        })}
      </ul>
    );
  return (
    <div className='relative overflow-hidden rounded-lg border'>
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id}>
              {group.headers.map((header) => (
                <TableHead key={header.id}>
                  {flexRender(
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
            <TableRow key={row.id}>
              {row.getVisibleCells().map((cell) => (
                <TableCell key={cell.id}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
