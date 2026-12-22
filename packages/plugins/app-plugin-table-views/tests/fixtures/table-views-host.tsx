// A devices list with table settings, the way an application page turns them on: declare the columns, call the views hook, send
// its request to the list endpoint and spread its table props into `DataTable`. Used by the client test and the
// browser fixture with the in-memory backend.
import type { ColumnDef } from '@tanstack/react-table';
import { useEffect, useState, type ReactElement } from 'react';

import { useTableViewsWith, type TableViewStore } from '../../client/index.js';

import type { TableSource } from '../../shared/table-views.js';
import { DataTable, DataTableColumnHeader } from './data-table.js';
import {
  deviceColumns,
  deviceSource,
  type Device,
} from './table-views-backend.js';

const tableColumns: ColumnDef<Device>[] = deviceColumns.map((spec) => ({
  id: spec.id,
  accessorFn: (row) => row[spec.id as keyof Device],
  header: ({ column }) => (
    <DataTableColumnHeader column={column} title={spec.label} />
  ),
  cell: ({ row }) =>
    spec.id === 'purchasedAt'
      ? row.original.purchasedAt.slice(0, 10)
      : String(row.original[spec.id as keyof Device]),
}));

export function DevicesTable({
  store,
  source = deviceSource,
  identity,
}: {
  readonly store: TableViewStore;
  /** Another list of the same devices, with settings of its own. */
  readonly source?: TableSource;
  readonly identity?: string;
}): ReactElement {
  const { request, tableProps } = useTableViewsWith(
    store,
    {
      source,
      columns: deviceColumns,
      defaultSort: [{ id: 'code', desc: false }],
      defaultPageSize: 10,
      export: { path: 'devices', fileName: 'devices.csv' },
    },
    identity,
  );
  const [page, setPage] = useState<{
    readonly key: string;
    readonly data: readonly Device[];
    readonly total: number;
  }>();
  const key = JSON.stringify(request);
  useEffect(() => {
    let active = true;
    void store.page('devices', JSON.parse(key)).then((result) => {
      if (active)
        setPage({
          key,
          data: result.data as Device[],
          total: result.meta?.total ?? 0,
        });
    });
    return () => {
      active = false;
    };
  }, [store, key]);
  return (
    <DataTable
      columns={tableColumns}
      data={page?.data ?? []}
      rowCount={page?.total}
      loading={page?.key !== key}
      loadingIdentity={key}
      getRowId={(row) => row.id}
      showSelectedCount={false}
      getColumnLabel={(column) =>
        deviceColumns.find((spec) => spec.id === column.id)?.label ?? column.id
      }
      renderCard={(row) => (
        <div className='rounded-lg border p-3 text-sm'>
          <div className='font-medium'>{row.original.code}</div>
          <div className='text-muted-foreground'>
            {row.original.name} · {row.original.status}
          </div>
        </div>
      )}
      {...tableProps}
    />
  );
}
