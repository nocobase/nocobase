// List page pattern: when people find, filter and open records of one kind.
// Uses PageContainer + PageHeader (one primary: Create), DataTable (listState → ListFeedback, URL search, filters,
// header sort, paging, phone cards with search/filter/sort on one row, Clear filters), RecordLink, StatusBadge,
// truncate + title for long text, "—" for empty values, and RowActions (menu, one `exposed` action).
import { listStateShowsData, resolveListState } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import type { ColumnDef } from '@tanstack/react-table';
import { SearchIcon } from 'lucide-react';
import { useMemo, type ReactElement, type ReactNode } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import {
  DataTable,
  DataTableColumnHeader,
  DataTableFilter,
} from '#components/data-table';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { RecordLink } from '#components/record-link';
import { RowActions } from '#components/row-actions';
import { Button } from '#components/ui/button';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '#components/ui/input-group';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#components/ui/select';
import { useListData } from '#hooks/use-list-data';
import { useListLocation } from '#hooks/use-list-location';
import { useTableUrlState } from '#hooks/use-table-url-state';
import { useUrlSearch } from '#hooks/use-url-search';
import {
  API,
  PROJECT_STATUSES,
  parseStatus,
  projectsScope,
  useProjectFormat,
  type Project,
  type ProjectList,
} from './model.js';
import { ProjectStatusBadge } from './status-badge.js';

/** The columns the endpoint sorts by; every other header offers no sort. */
const SORT_COLUMNS = ['name', 'dueDate', 'amount'] as const;

export default function UiReferenceListPage(): ReactElement {
  const { t } = useTranslation();
  const format = useProjectFormat();
  const { active, params } = useListLocation();
  const location = useLocation();
  const searchBox = useUrlSearch({ resetParams: ['page'] });
  const q = params.get('q')?.trim() ?? '';
  const statusFilter = parseStatus(params.get('status'));
  const sort = SORT_COLUMNS.find((column) => column === params.get('sort'));
  const query = new URLSearchParams();
  if (q) query.set('q', q);
  if (statusFilter) query.set('status', statusFilter);
  if (sort) {
    query.set('sort', sort);
    query.set('order', params.get('order') === 'desc' ? 'desc' : 'asc');
  }
  const requestPath = query.size ? `${API}?${query}` : API;
  const request = useListData<ProjectList>(requestPath, {
    active,
    keepPreviousData: true,
    scopes: [projectsScope],
  });
  const current = request.path === requestPath ? request.data : undefined;
  const tableState = useTableUrlState({
    active,
    revision: request.revision,
    sortColumns: SORT_COLUMNS,
    rowCount:
      current && !request.loading && !request.error
        ? current.data.length
        : undefined,
  });
  const filtered = Boolean(q || statusFilter);
  // One state for the whole body (table.md section 7); DataTable renders it through ListFeedback.
  const listState = resolveListState(
    {
      data: current,
      error: tableState.error ?? request.error,
      isPending: request.loading && !current,
    },
    current?.data.length ?? 0,
    filtered,
  );
  const rows = listStateShowsData(listState) ? current?.data : undefined;
  const statusItems = [
    // The filter's "all" choice has its own key; the column keeps its field name.
    { value: 'all', label: t('uiReference.filterAllStatuses') },
    ...PROJECT_STATUSES.map((value) => ({
      value,
      label: format.status(value),
    })),
  ];
  const columns = useMemo<ColumnDef<Project>[]>(
    () => [
      {
        accessorKey: 'name',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title={t('uiReference.name')}
          />
        ),
        enableHiding: false,
        // The first column names the record and opens its page (T1.3); a long name ends in an ellipsis and shows
        // whole on hover.
        cell: ({ row }) => (
          <RecordLink
            to={{ pathname: row.original.id, search: location.search }}
            className='block max-w-64 truncate'
            title={row.original.name}
          >
            {row.original.name}
          </RecordLink>
        ),
      },
      {
        accessorKey: 'status',
        header: t('uiReference.status'),
        cell: ({ row }) => <ProjectStatusBadge status={row.original.status} />,
      },
      {
        accessorKey: 'owner',
        header: t('uiReference.owner'),
        cell: ({ row }) => (
          <Value>
            {row.original.owner ? (
              <span
                className='block max-w-40 truncate'
                title={row.original.owner}
              >
                {row.original.owner}
              </span>
            ) : null}
          </Value>
        ),
      },
      {
        accessorKey: 'dueDate',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title={t('uiReference.dueDate')}
          />
        ),
        enableHiding: false,
        cell: ({ row }) => (
          <Value>
            {row.original.dueDate ? (
              <span className='tabular-nums'>
                {format.date(row.original.dueDate)}
              </span>
            ) : null}
          </Value>
        ),
      },
      {
        accessorKey: 'amount',
        // A number column: right-aligned header and cells, tabular figures, thousands separators.
        header: ({ column }) => (
          <div className='flex justify-end'>
            <DataTableColumnHeader
              column={column}
              title={t('uiReference.amount')}
            />
          </div>
        ),
        enableHiding: false,
        cell: ({ row }) => (
          <div className='text-right tabular-nums'>
            <Value>
              {row.original.amount === null
                ? null
                : format.amount(row.original.amount)}
            </Value>
          </div>
        ),
      },
      {
        id: 'actions',
        // The actions column keeps a name for screen readers and shows no header text (T1.5).
        header: () => (
          <span className='sr-only'>{t('uiReference.actions')}</span>
        ),
        cell: ({ row }) => (
          <RowActions
            label={t('uiReference.actionsFor', { name: row.original.name })}
            actions={[
              {
                key: 'view',
                label: t('uiReference.quickView'),
                render: (
                  <Link
                    to={{
                      pathname: `${row.original.id}/drawer`,
                      search: location.search,
                    }}
                  />
                ),
              },
              {
                key: 'edit',
                label: t('uiReference.editAction'),
                render: (
                  <Link
                    to={{
                      pathname: `${row.original.id}/edit`,
                      search: location.search,
                    }}
                  />
                ),
              },
              {
                key: 'print',
                label: t('uiReference.printAction'),
                render: <Link to={`${row.original.id}/print`} />,
              },
            ]}
            // Every action stays in the "⋮" menu unless the user or a confirmed page design shows one beside it.
            // This page's design shows Quick view, so it alone is exposed; never choose one by how often it is used.
            exposed={['view']}
          />
        ),
      },
    ],
    [t, format, location.search],
  );
  // Create waits for a successful read, so a denied or failed list never offers it.
  const canCreate =
    listState === 'ready' ||
    listState === 'empty' ||
    listState === 'no-results' ||
    listState === 'refresh-failed';
  return (
    <PageContainer>
      <PageHeader
        title={t('uiReference.title')}
        description={t('uiReference.description')}
        // At most one primary button: Create. Other page actions are outline buttons before it.
        actions={
          <>
            <Button
              variant='outline'
              render={<Link to='settings' />}
              nativeButton={false}
            >
              {t('uiReference.settings')}
            </Button>
            {canCreate ? (
              <Button
                render={
                  <Link to={{ pathname: 'new', search: location.search }} />
                }
                nativeButton={false}
              >
                {t('uiReference.create')}
              </Button>
            ) : null}
          </>
        }
      />
      {current && current.meta.total > current.data.length ? (
        <p className='text-sm text-muted-foreground'>{t('uiReference.cap')}</p>
      ) : null}
      <DataTable
        {...tableState}
        columns={columns}
        data={rows ?? []}
        getRowId={(row) => row.id}
        showSelectedCount={false}
        // Loading, "No data yet" with this business line, "No results" with Clear filters, failed with Retry, denied.
        listState={listState}
        loading={active && request.loading}
        loadingIdentity={requestPath}
        onRetry={request.reload}
        emptyMessage={t('uiReference.empty')}
        // One row on every width (mobile.md M4.1): search first, then the filters (a Filters sheet on a phone) and,
        // on a phone, the Sort menu. Never lay these out yourself in `toolbar`.
        search={
          <InputGroup className='min-w-0 flex-1'>
            <InputGroupAddon>
              <SearchIcon aria-hidden='true' />
            </InputGroupAddon>
            <InputGroupInput
              type='search'
              aria-label={t('uiReference.searchPlaceholder')}
              placeholder={t('uiReference.searchPlaceholder')}
              {...searchBox.inputProps}
            />
          </InputGroup>
        }
        filters={
          <DataTableFilter label={t('uiReference.status')}>
            <Select
              items={statusItems}
              value={statusFilter ?? 'all'}
              onValueChange={(value) =>
                searchBox.updateParams((next) => {
                  if (parseStatus(value)) next.set('status', value!);
                  else next.delete('status');
                  next.delete('page');
                })
              }
            >
              <SelectTrigger
                className='w-40'
                aria-label={t('uiReference.status')}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className='w-auto max-w-[min(var(--container-sm),var(--available-width))] min-w-(--anchor-width) [&_[data-slot=select-item]>:first-child]:whitespace-normal'>
                <SelectGroup>
                  {statusItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </DataTableFilter>
        }
        filterCount={statusFilter ? 1 : 0}
        getColumnLabel={(column) => t(`uiReference.${column.id}`)}
        filtered={filtered}
        onClearFilters={() => searchBox.clear((next) => next.delete('status'))}
        // A phone card (mobile.md M3): the name and its small StatusBadge first, then the key fields as label–value
        // pairs, and the row's own actions (`card.actions`) at the end.
        renderCard={(row, card) => (
          <div className='flex items-start gap-3 rounded-lg border p-4'>
            <div className='flex min-w-0 flex-1 flex-col gap-2'>
              <div className='flex flex-wrap items-center gap-2'>
                <RecordLink
                  to={{ pathname: row.original.id, search: location.search }}
                  className='min-w-0 break-words'
                >
                  {row.original.name}
                </RecordLink>
                <ProjectStatusBadge status={row.original.status} size='sm' />
              </div>
              <dl className='grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm'>
                <dt className='text-muted-foreground'>
                  {t('uiReference.owner')}
                </dt>
                <dd className='min-w-0 truncate'>
                  <Value>{row.original.owner}</Value>
                </dd>
                <dt className='text-muted-foreground'>
                  {t('uiReference.dueDate')}
                </dt>
                <dd className='tabular-nums'>
                  <Value>
                    {row.original.dueDate
                      ? format.date(row.original.dueDate)
                      : null}
                  </Value>
                </dd>
                <dt className='text-muted-foreground'>
                  {t('uiReference.amount')}
                </dt>
                <dd className='tabular-nums'>
                  <Value>
                    {row.original.amount === null
                      ? null
                      : format.amount(row.original.amount)}
                  </Value>
                </dd>
              </dl>
            </div>
            {card.actions}
          </div>
        )}
      />
      <Outlet />
    </PageContainer>
  );
}

/** An empty value is a muted "—", in tables, cards and field lists alike. */
function Value({ children }: { readonly children: ReactNode }): ReactElement {
  return children === null || children === undefined || children === '' ? (
    <span className='text-muted-foreground'>—</span>
  ) : (
    <>{children}</>
  );
}
