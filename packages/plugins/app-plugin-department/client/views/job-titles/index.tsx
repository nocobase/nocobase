import { ListEmpty, resolveListState } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import { BriefcaseBusinessIcon, PlusIcon } from 'lucide-react';
import { useCallback, useMemo, useState, type ReactElement } from 'react';
import {
  Outlet,
  useLocation,
  useNavigate,
  useSearchParams,
  type NavigateOptions,
} from 'react-router';

import { NoAccess } from '../../components/department-frame.js';
import { useDepartmentFrameActions } from '../../components/department-frame-actions.js';
import {
  DataTable,
  DataTableFilter,
  DataTableSearch,
} from '../../components/data-table/index.js';
import { RefreshButton } from '../../components/refresh-button.js';
import { DirectoryLoading } from '../../components/directory-loading.js';
import { SegmentedFilter } from '../../components/segmented-filter.js';
import { Button } from '../../components/ui/button.js';
import { useDepartmentWorkspace } from '../../hooks/use-department-workspace.js';
import { useIsMobile } from '../../hooks/use-mobile.js';
import { useRowHighlight } from '../../hooks/use-row-highlight.js';
import {
  readTableUrlState,
  useTableUrlState,
} from '../../hooks/use-table-url-state.js';
import { useDepartmentAccess } from '../../lib/access.js';
import {
  useDepartmentApi,
  useLoad,
  type JobTitleOrder,
} from '../../lib/api.js';
import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from '../../lib/pagination.js';
import { createButtonVariant } from '../../lib/workspace.js';
import { DEPARTMENT_NAMESPACE } from '../../namespace.js';
import { JobTitleName, JobTitleStatus } from './job-title-cells.js';
import { useJobTitleColumns } from './use-job-title-columns.js';
import {
  holdersText,
  useJobTitleActions,
  type JobTitlesOutletContext,
} from './shared.js';

const STATUSES = ['all', 'enabled', 'disabled'] as const;

const TABLE_URL = {
  defaultPageSize: DEFAULT_PAGE_SIZE,
  pageSizeOptions: PAGE_SIZES,
  sortColumns: ['name', 'activeCount', 'departmentCount'],
  sortFormat: 'orderBy',
} as const;

/** Adds a job title; `compact` leaves only its icon on a narrow phone. */
function AddButton({
  label,
  variant,
  onAdd,
  compact = false,
}: {
  readonly label: string;
  readonly variant: 'default' | 'outline';
  readonly onAdd: () => void;
  readonly compact?: boolean;
}): ReactElement {
  return (
    <Button
      variant={variant}
      onClick={onAdd}
      aria-label={label}
      className={cn(
        compact &&
          'shrink-0 max-sm:size-8 max-sm:px-0 max-sm:has-data-[icon=inline-start]:pl-0 max-sm:has-data-[icon=inline-end]:pr-0',
      )}
    >
      <PlusIcon aria-hidden='true' />
      <span className={cn(compact && 'max-sm:sr-only')}>{label}</span>
    </Button>
  );
}

export function JobTitlesView(): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const access = useDepartmentAccess();
  const api = useDepartmentApi();
  const navigate = useNavigate();
  const location = useLocation();
  const mobile = useIsMobile();
  const { createButton, revision, highlight } = useDepartmentWorkspace();
  const [params, setParams] = useSearchParams();
  const statusParam = params.get('status');
  const status = STATUSES.includes(statusParam as (typeof STATUSES)[number])
    ? (statusParam as (typeof STATUSES)[number])
    : 'all';
  const { paginationState, sortingState } = readTableUrlState(
    params,
    TABLE_URL,
  );
  const page = paginationState.pageIndex + 1;
  const { pageSize } = paginationState;
  // The URL's sort is checked against `sortColumns`, whose fields the API names the same way.
  const [sort] = sortingState;
  const orderBy = sort
    ? (`${sort.id}${sort.desc ? ' desc' : ''}` as JobTitleOrder)
    : undefined;
  const search = params.get('q') ?? '';
  const update = useCallback(
    (changes: Record<string, string | null>, options: NavigateOptions = {}) =>
      setParams((current) => {
        const next = new URLSearchParams(current);
        for (const [key, value] of Object.entries(changes))
          if (value === null) next.delete(key);
          else next.set(key, value);
        return next;
      }, options),
    [setParams],
  );
  const queryKey = JSON.stringify([page, pageSize, status, search, orderBy]);
  const list = useLoad(
    () =>
      api.jobTitles({
        page,
        pageSize,
        status: status === 'all' ? undefined : status,
        search: search || undefined,
        orderBy,
      }),
    queryKey,
    { enabled: access.read, revision },
  );
  const listRef = useRowHighlight(
    highlight?.kind === 'jobTitle' ? highlight : undefined,
    list.data,
  );
  const table = useTableUrlState({
    ...TABLE_URL,
    rowCount: list.loading || list.error ? undefined : list.data?.meta.total,
  });
  const reload = list.reload;
  const actions = useJobTitleActions(reload);
  const { columns, columnLabel } = useJobTitleColumns(access.manage, actions);
  const counts = list.data?.meta.counts;
  // The last counts that arrived, kept while a search, a filter or a reload loads, so the page decides between the
  // empty box and the list from known data instead of showing the list's toolbar before the first answer.
  const [knownCounts, setKnownCounts] = useState(counts);
  if (counts && counts !== knownCounts) setKnownCounts(counts);
  const failed = Boolean(list.failure);
  const { search: listSearch } = location;
  const add = useCallback(
    () => void navigate({ pathname: 'new', search: listSearch }),
    [navigate, listSearch],
  );
  // The header offers the first job title and every later one in the same place, once it is known which it is.
  const canAdd = access.manage && Boolean(knownCounts);
  const addLabel = t('jobTitle.add');
  const addVariant = createButtonVariant(createButton, 'default');
  const addButton = useMemo(
    () => ({ label: addLabel, variant: addVariant, onAdd: add }),
    [add, addLabel, addVariant],
  );
  const refreshLabel = t('common.refresh');
  const headerActions = useMemo(
    () =>
      access.read ? (
        <>
          {canAdd ? <AddButton {...addButton} compact={mobile} /> : null}
          <RefreshButton
            label={refreshLabel}
            refreshing={list.loading}
            onRefresh={reload}
          />
        </>
      ) : null,
    [
      access.read,
      addButton,
      canAdd,
      list.loading,
      mobile,
      refreshLabel,
      reload,
    ],
  );
  // Embedded without the module's header, the page offers the button itself.
  const framed = useDepartmentFrameActions(headerActions);
  if (!access.loading && !access.read) return <NoAccess />;
  const rows = list.data?.data ?? [];
  const outlet: JobTitlesOutletContext = { reload, rows };
  const filtered = search !== '' || status !== 'all';
  // Until the first counts arrive a neutral placeholder shows, so the empty state does not flash. No
  // job title exists at all, whatever the search and status filter: one message replaces the
  // search, the filter and the table. A search or filter without matches keeps the table's own message, and a failed
  // load shows its retry even when the last known counts were empty.
  let layout: ReactElement;
  if (!knownCounts && !failed)
    layout = <DirectoryLoading label={t('common.loading')} />;
  else if (knownCounts && knownCounts.all === 0 && !failed)
    layout = (
      <ListEmpty
        icon={<BriefcaseBusinessIcon />}
        title={t('empty.noJobTitles')}
        description={t(
          access.manage ? 'empty.jobTitlesHint' : 'empty.jobTitlesReadOnly',
        )}
        action={!framed && canAdd ? <AddButton {...addButton} /> : undefined}
      />
    );
  else
    layout = (
      <section ref={listRef} aria-label={t('tabs.jobTitles')}>
        <DataTable
          {...table}
          columns={columns}
          data={rows}
          getRowId={(row) => row.id}
          manualPagination
          manualSorting
          rowCount={list.data?.meta.total ?? 0}
          showSelectedCount={false}
          paginationSummary={
            list.data
              ? t('pager.total.jobTitles', { count: list.data.meta.total })
              : undefined
          }
          loading={list.loading}
          loadingIdentity={queryKey}
          listState={resolveListState(
            {
              data: list.data,
              error: table.error ?? list.failure,
              isPending: list.loading && !list.data,
            },
            list.data?.meta.total ?? 0,
            filtered,
          )}
          onRetry={list.reload}
          filtered={filtered}
          onClearFilters={() =>
            update({ q: null, status: null, page: null }, { replace: true })
          }
          filterCount={status === 'all' ? 0 : 1}
          search={
            <DataTableSearch
              label={t('jobTitle.searchName')}
              value={search}
              onSearch={(value) =>
                update({ q: value || null, page: null }, { replace: true })
              }
            />
          }
          filters={
            <DataTableFilter label={t('jobTitle.statusFilter')}>
              <SegmentedFilter
                label={t('jobTitle.statusFilter')}
                value={status}
                options={STATUSES.map((value) => ({
                  value,
                  label: t(`jobTitle.filter.${value}`),
                  count: counts?.[value],
                }))}
                onChange={(value) =>
                  update({
                    status: value === 'all' ? null : value,
                    page: null,
                  })
                }
              />
            </DataTableFilter>
          }
          // Last on the row, after Clear filters.
          toolbar={
            !framed && canAdd
              ? () => (
                  <div className='order-last ms-auto'>
                    <AddButton {...addButton} compact={mobile} />
                  </div>
                )
              : undefined
          }
          getColumnLabel={columnLabel}
          renderCard={({ original: jobTitle }, card) => (
            <article
              aria-label={jobTitle.name}
              className='flex items-start gap-3 rounded-lg border p-4'
            >
              <div className='min-w-0 flex-1 space-y-1'>
                <div className='flex flex-wrap items-center gap-x-2 gap-y-1'>
                  <JobTitleName jobTitle={jobTitle} className='wrap-anywhere' />
                  <JobTitleStatus jobTitle={jobTitle} />
                </div>
                <p className='text-sm text-muted-foreground'>
                  {holdersText(t, jobTitle)}
                </p>
              </div>
              {card.actions}
            </article>
          )}
        />
      </section>
    );

  // The drawers and dialogs stay at one place in the tree whichever state shows, so a drawer opened by address keeps
  // its state and focus when the first list arrives.
  return (
    <>
      {layout}
      {actions.element}
      <Outlet context={outlet} />
    </>
  );
}
