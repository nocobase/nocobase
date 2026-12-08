import { listStateShowsData, resolveListState } from '@nocobase/app-client';
import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { useEffect, useMemo, useRef, type ReactElement } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { SearchIcon } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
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
import { Card, CardDescription, CardHeader } from '#components/ui/card';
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
import { Skeleton } from '#components/ui/skeleton';
import { type DataChange } from '#hooks/use-data-changes';
import { useListData } from '#hooks/use-list-data';
import { useListLocation } from '#hooks/use-list-location';
import { useTableUrlState } from '#hooks/use-table-url-state';
import { useUrlSearch } from '#hooks/use-url-search';
import { projectsScope } from './scopes.js';
import { formatDueDate } from './fields.js';
import {
  PROJECT_STATUSES,
  parseProjectStatus,
  useProjectStatusLabel,
  type ProjectStatus,
} from './status.js';
import { ProjectStatusBadge } from './status-badge.js';

export interface SkillProject {
  id: string;
  name: string;
  status: ProjectStatus;
  /** A calendar date as 'yyyy-MM-dd', or null when none is set. */
  dueDate: string | null;
  description: string | null;
}

export interface SkillProjectList {
  data: SkillProject[];
  meta: { total: number };
}

/** The columns the endpoint sorts by; every other header offers no sort. */
const SORT_COLUMNS = ['name', 'dueDate'] as const;

/**
 * The list page pattern: PageHeader with the page's actions, then one DataTable whose toolbar holds the search, the
 * filters and (on phones) the sort, whose body shows every list state through ListFeedback, and whose rows become
 * cards on phones.
 */
export default function SkillProjectsPage(): ReactElement {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { active, params } = useListLocation();
  const location = useLocation();
  const searchBox = useUrlSearch({ resetParams: ['page'] });
  const statusLabel = useProjectStatusLabel();
  const q = params.get('q')?.trim() ?? '';
  const statusFilter = parseProjectStatus(params.get('status'));
  const sort = SORT_COLUMNS.find((column) => column === params.get('sort'));
  const listQuery = new URLSearchParams();
  if (q) listQuery.set('q', q);
  if (statusFilter) listQuery.set('status', statusFilter);
  if (sort) {
    listQuery.set('sort', sort);
    listQuery.set('order', params.get('order') === 'desc' ? 'desc' : 'asc');
  }
  const requestPath = listQuery.size
    ? `${projectsScope}?${listQuery}`
    : projectsScope;
  // Searched, filtered or re-sorted rows wait for the read to place a new record.
  const defaultOrder = !listQuery.size;
  const request = useListData<SkillProjectList>(requestPath, {
    active,
    keepPreviousData: true,
    scopes: [projectsScope],
    // Show a confirmed write at once; the verification read follows.
    merge: (current, change) => mergeProjects(current, change, defaultOrder),
  });
  const summary = useListData<{ data: { total: number } }>(
    `${projectsScope}/summary`,
    { active, keepPreviousData: true, scopes: [projectsScope] },
  );
  const hasCurrentResponse = request.path === requestPath;
  const response = hasCurrentResponse ? request.data : undefined;
  const tableState = useTableUrlState({
    active,
    revision: request.revision,
    sortColumns: SORT_COLUMNS,
    rowCount:
      hasCurrentResponse && !request.loading && !request.error
        ? response?.data.length
        : undefined,
  });
  // One state for the whole body: loading, empty, no results, failed, denied or rows (table.md section 7).
  const listState = resolveListState(
    {
      data: response,
      error: tableState.error ?? request.error,
      isPending: request.loading && !hasCurrentResponse,
    },
    response?.data.length ?? 0,
    Boolean(q || statusFilter),
  );
  const rows = listStateShowsData(listState) ? response?.data : undefined;
  const returnTargetRef = useRef<HTMLDivElement>(null);
  const returningRef = useRef(false);
  useEffect(() => {
    if (!active) {
      returningRef.current = true;
      return;
    }
    if (!returningRef.current) return;
    // Let the overlay restore its opener first; direct links and removed rows
    // still need a stable destination after the return read has settled.
    const frame = requestAnimationFrame(() => {
      if (!document.activeElement || document.activeElement === document.body)
        returnTargetRef.current?.focus();
      if (!request.loading) returningRef.current = false;
    });
    return () => cancelAnimationFrame(frame);
  }, [active, request.loading, request.data]);
  const changeStatus = (value: string | null) =>
    searchBox.updateParams((next) => {
      if (parseProjectStatus(value)) next.set('status', value!);
      else next.delete('status');
      next.delete('page');
    });
  const clearFilters = () =>
    searchBox.clear((next) => {
      next.delete('status');
    });
  const statusItems = [
    { value: 'all', label: t('skillProjects.allStatuses') },
    ...PROJECT_STATUSES.map((value) => ({ value, label: statusLabel(value) })),
  ];
  const columns = useMemo<ColumnDef<SkillProject>[]>(
    () => [
      {
        accessorKey: 'name',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title={t('skillProjects.name')}
          />
        ),
        enableHiding: false,
        // The first column names the record and opens its page (T1.3); a long name ends in an ellipsis and shows
        // whole on hover (ui-baseline.md rule 6).
        cell: ({ row }) => (
          <RecordLink
            to={{
              pathname: `${row.original.id}/details`,
              search: location.search,
            }}
            className='block max-w-64 truncate'
            title={row.original.name}
          >
            {row.original.name}
          </RecordLink>
        ),
      },
      {
        accessorKey: 'status',
        header: t('skillProjects.status'),
        cell: ({ row }) => <ProjectStatusBadge status={row.original.status} />,
      },
      {
        accessorKey: 'dueDate',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title={t('skillProjects.dueDate')}
          />
        ),
        enableHiding: false,
        // A date column sorts without being asked (T1.8); an empty value is a muted "—".
        cell: ({ row }) =>
          row.original.dueDate ? (
            <span className='tabular-nums'>
              {formatDueDate(row.original.dueDate, locale)}
            </span>
          ) : (
            <span className='text-muted-foreground'>—</span>
          ),
      },
      {
        id: 'actions',
        // The actions column keeps a name for screen readers and shows no header text (T1.5).
        header: () => (
          <span className='sr-only'>{t('skillProjects.actions')}</span>
        ),
        cell: ({ row }) => (
          <RowActions
            label={t('skillProjects.actionsFor', { name: row.original.name })}
            actions={[
              {
                key: 'view',
                label: t('skillProjects.quickView'),
                render: (
                  <Link
                    to={{
                      pathname: `${row.original.id}/preview`,
                      search: location.search,
                    }}
                  />
                ),
              },
              {
                key: 'edit',
                label: t('skillProjects.editAction'),
                render: (
                  <Link
                    to={{
                      pathname: `${row.original.id}/edit`,
                      search: location.search,
                    }}
                  />
                ),
              },
            ]}
            // Every action stays in the "⋮" menu. Only when the user or a confirmed page design shows one action
            // beside it, name that action: exposed={['edit']}. Never choose it by how often it is used.
          />
        ),
      },
    ],
    [t, locale, location.search],
  );
  // Create waits for a successful read, so a denied or failed list never offers it.
  const canCreate =
    listState === 'ready' ||
    listState === 'empty' ||
    listState === 'no-results' ||
    listState === 'refresh-failed';
  return (
    <PageContainer>
      <div
        ref={returnTargetRef}
        tabIndex={-1}
        role='region'
        aria-label={t('skillProjects.title')}
      >
        <PageHeader
          title={t('skillProjects.title')}
          description={t('skillProjects.description')}
          // At most one primary button: Create. Other page actions are outline buttons before it.
          actions={
            <>
              <Button
                variant='outline'
                render={<Link to={{ pathname: 'settings' }} />}
                nativeButton={false}
              >
                {t('skillProjects.settings')}
              </Button>
              {canCreate ? (
                <Button
                  render={
                    <Link to={{ pathname: 'new', search: location.search }} />
                  }
                  nativeButton={false}
                >
                  {t('skillProjects.create')}
                </Button>
              ) : null}
            </>
          }
        />
      </div>
      <ProjectsMetric
        total={summary.error ? undefined : summary.data?.data.total}
        failed={Boolean(summary.error)}
      />
      {response && response.meta.total > response.data.length ? (
        <p className='text-sm text-muted-foreground'>
          {t('skillProjects.cap')}
        </p>
      ) : null}
      <DataTable
        paginationState={tableState.paginationState}
        onPaginationChange={tableState.onPaginationChange}
        pageSizeOptions={tableState.pageSizeOptions}
        manualSorting
        sortingState={tableState.sortingState}
        onSortingChange={tableState.onSortingChange}
        sortableColumns={tableState.sortableColumns}
        columns={columns}
        data={rows ?? []}
        getRowId={(row) => row.id}
        showSelectedCount={false}
        // Every state of the body comes from listState and renders through ListFeedback: Loading, "No data yet" with
        // this business line, "No results" with Clear filters, a failed read with Retry, and access denied.
        listState={listState}
        loading={active && request.loading}
        loadingIdentity={requestPath}
        onRetry={request.reload}
        emptyMessage={t('skillProjects.empty')}
        // One row on every width (mobile.md M4.1): the search box first, then the status filter inline from md up
        // or, on a phone, an icon Filters button opening a bottom sheet, and on a phone an icon Sort menu with
        // the translated column names. Never lay these out yourself.
        search={
          <InputGroup className='min-w-0 flex-1'>
            <InputGroupAddon>
              <SearchIcon aria-hidden='true' />
            </InputGroupAddon>
            <InputGroupInput
              type='search'
              aria-label={t('skillProjects.search')}
              placeholder={t('skillProjects.search')}
              {...searchBox.inputProps}
            />
          </InputGroup>
        }
        filters={
          <DataTableFilter label={t('skillProjects.status')}>
            <Select
              items={statusItems}
              value={statusFilter ?? 'all'}
              onValueChange={changeStatus}
            >
              <SelectTrigger
                className='w-40'
                aria-label={t('skillProjects.status')}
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
        getColumnLabel={(column) =>
          column.id === 'dueDate'
            ? t('skillProjects.dueDate')
            : t('skillProjects.name')
        }
        // "Clear filters" joins the row while the search or the filter is applied, with results too (rule 5).
        filtered={Boolean(q || statusFilter)}
        onClearFilters={clearFilters}
        // Phones show one card per project (mobile.md M3): the name opens its page, the status follows as a small
        // StatusBadge with the due date, and the row's own actions cell (the "⋮" menu) ends the card.
        renderCard={(row, card) => (
          <div className='flex items-center gap-3 rounded-lg border p-4'>
            <div className='flex min-w-0 flex-1 flex-col items-start gap-1.5'>
              <RecordLink
                to={{
                  pathname: `${row.original.id}/details`,
                  search: location.search,
                }}
                className='max-w-full break-words'
              >
                {row.original.name}
              </RecordLink>
              <div className='flex flex-wrap items-center gap-2 text-sm text-muted-foreground'>
                <ProjectStatusBadge status={row.original.status} size='sm' />
                {row.original.dueDate ? (
                  <span className='tabular-nums'>
                    {formatDueDate(row.original.dueDate, locale)}
                  </span>
                ) : null}
              </div>
            </div>
            {card.actions}
          </div>
        )}
      />
      <Outlet />
    </PageContainer>
  );
}

/** Applies confirmed results to the shown rows, in the endpoint's order. */
function mergeProjects(
  current: SkillProjectList,
  change: DataChange,
  defaultOrder: boolean,
): SkillProjectList | undefined {
  let rows = current.data;
  let total = current.meta.total;
  let changed = false;
  for (const [scope, value] of Object.entries(change.results ?? {})) {
    const [resource, id, ...rest] = scope.split('/');
    if (resource !== projectsScope || !id || rest.length) continue;
    const existed = rows.some((row) => row.id === id);
    if (value === null) {
      if (!existed) continue;
      rows = rows.filter((row) => row.id !== id);
      total -= 1;
    } else {
      const project = (value as { data: SkillProject }).data;
      if (existed) rows = rows.map((row) => (row.id === id ? project : row));
      else if (defaultOrder) {
        rows = [...rows, project]
          .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
          .slice(0, 100);
        total += 1;
      } else continue;
    }
    changed = true;
  }
  return changed ? { data: rows, meta: { total } } : undefined;
}

function ProjectsMetric({
  total,
  failed,
}: {
  readonly total: number | undefined;
  readonly failed: boolean;
}): ReactElement {
  const { t } = useTranslation();
  return (
    <Card size='sm' className='w-full sm:max-w-56'>
      <CardHeader>
        <CardDescription>{t('skillProjects.totalMetric')}</CardDescription>
        {/* The card's own title size is fixed for small cards; a metric needs a larger figure. */}
        <div
          className='font-heading text-2xl font-semibold tabular-nums'
          data-testid='projects-total'
        >
          {failed ? (
            t('skillProjects.metricUnavailable')
          ) : total === undefined ? (
            <Skeleton
              className='h-8 w-12'
              aria-label={t('skillProjects.loading')}
            />
          ) : (
            total
          )}
        </div>
      </CardHeader>
    </Card>
  );
}
