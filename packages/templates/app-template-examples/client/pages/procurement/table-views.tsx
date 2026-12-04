import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from '@nocobase/i18n/client';
import {
  listQuery,
  useTableViews,
  type TableViewColumnSpec,
} from '@nocobase/app-plugin-table-views/client';
import { Link, Outlet, useLocation } from 'react-router';
import { DataTable } from '#components/data-table';
import { RecordLink } from '#components/record-link';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { Button } from '#components/ui/button';
import { Alert, AlertDescription } from '#components/ui/alert';
import { useListData } from '#hooks/use-list-data';
import { type ProcurementDetail } from '../../../shared/procurement.js';
import {
  PROCUREMENT_TABLE_PATH,
  procurementTableSource,
} from '../../../shared/procurement-table.js';

type Record = ProcurementDetail['record'];

/**
 * The procurement list with table settings: each person chooses its columns, widths, sort, default conditions, row
 * height and rows per page, and exports what it shows. Rendered only while the application registers
 * `@nocobase/app-plugin-table-views`.
 */
export default function ProcurementTableViewsPage() {
  const { t } = useTranslation();
  const location = useLocation();
  const amount = (row: Record) => (row.totalMinor / 100).toFixed(2);
  const columns: TableViewColumnSpec<Record>[] = [
    { id: 'title', label: t('procurement.name') },
    {
      id: 'status',
      label: t('procurementTable.status'),
      exportValue: (row) => t(`procurement.${row.status}`),
      options: procurementTableSource.fields.status.values.map((value) => ({
        value,
        label: t(`procurement.${value}`),
      })),
    },
    { id: 'totalMinor', label: t('procurement.total'), exportValue: amount },
    {
      id: 'createdAt',
      label: t('procurementTable.created'),
      hidden: true,
      exportValue: (row) => row.createdAt,
    },
  ];
  const { request, tableProps } = useTableViews<Record>({
    source: procurementTableSource,
    columns,
    defaultSort: [{ id: 'createdAt', desc: true }],
    defaultPageSize: 20,
    export: {
      path: PROCUREMENT_TABLE_PATH,
      fileName: t('procurementTable.fileName'),
    },
  });
  const list = useListData<{ data: Record[]; meta: { total: number } }>(
    listQuery(PROCUREMENT_TABLE_PATH, request),
  );
  const context = useListData<{ data: { request: boolean; review: boolean } }>(
    'procurement/context',
  );
  const tableColumns: ColumnDef<Record>[] = [
    {
      id: 'title',
      accessorKey: 'title',
      header: t('procurement.name'),
      cell: ({ row }) => (
        <RecordLink to={{ pathname: row.original.id, search: location.search }}>
          {row.original.title || t('procurement.draft')}
        </RecordLink>
      ),
    },
    {
      id: 'status',
      accessorKey: 'status',
      header: t('procurementTable.status'),
      cell: ({ row }) => t(`procurement.${row.original.status}`),
    },
    {
      id: 'totalMinor',
      accessorKey: 'totalMinor',
      header: t('procurement.total'),
      cell: ({ row }) => amount(row.original),
    },
    {
      id: 'createdAt',
      accessorKey: 'createdAt',
      header: t('procurementTable.created'),
      cell: ({ row }) => new Date(row.original.createdAt).toLocaleString(),
    },
  ];
  return (
    <PageContainer>
      <PageHeader
        title={t('procurement.title')}
        description={t('procurement.description')}
        actions={
          context.data?.data.request ? (
            <Button
              render={
                <Link to={{ pathname: 'new', search: location.search }} />
              }
              nativeButton={false}
            >
              {t('procurement.new')}
            </Button>
          ) : null
        }
      />
      {context.data &&
      !context.data.data.request &&
      !context.data.data.review ? (
        <Alert>
          <AlertDescription>{t('procurement.denied')}</AlertDescription>
        </Alert>
      ) : null}
      {list.error ? (
        <Alert variant='destructive'>
          <AlertDescription>
            {t('procurement.failed')}{' '}
            <Button variant='outline' onClick={list.reload}>
              {t('procurement.retry')}
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}
      <DataTable
        columns={tableColumns}
        data={list.data?.data ?? []}
        loading={list.loading}
        rowCount={list.data?.meta.total ?? 0}
        getRowId={(row) => row.id}
        showSelectedCount={false}
        emptyMessage={t('procurement.empty')}
        getColumnLabel={(column) =>
          columns.find((spec) => spec.id === column.id)?.label ?? column.id
        }
        renderCard={(row) => (
          <div className='flex items-start justify-between gap-3 rounded-lg border p-4 text-sm'>
            <div className='flex min-w-0 flex-col gap-1'>
              <RecordLink
                to={{ pathname: row.original.id, search: location.search }}
                className='break-words'
              >
                {row.original.title || t('procurement.draft')}
              </RecordLink>
              <span className='text-muted-foreground'>
                {t(`procurement.${row.original.status}`)}
              </span>
            </div>
            <span className='shrink-0 tabular-nums'>
              {amount(row.original)}
            </span>
          </div>
        )}
        {...tableProps}
      />
      <Outlet context={{ reload: list.reload }} />
    </PageContainer>
  );
}
