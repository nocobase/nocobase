import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import {
  BriefcaseBusinessIcon,
  EllipsisIcon,
  PlusIcon,
  SearchIcon,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactElement,
} from 'react';
import {
  Outlet,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router';

import { LoadingRows, NoAccess } from '../../components/department-frame.js';
import { useDepartmentFrameActions } from '../../components/department-frame-actions.js';
import { MobileFilterSheet } from '../../components/mobile-filter-sheet.js';
import { RefreshButton } from '../../components/refresh-button.js';
import {
  DirectoryEmpty,
  DirectoryLoading,
} from '../../components/directory-empty.js';
import { Pager } from '../../components/pager.js';
import { pageSizeParam, parsePageSize } from '../../lib/pagination.js';
import { StatusBadge } from '../../components/status-badge.js';
import { Button } from '../../components/ui/button.js';
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyTitle,
} from '../../components/ui/empty.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '../../components/ui/input-group.js';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '../../components/ui/sheet.js';
import { Switch } from '../../components/ui/switch.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table.js';
import {
  ToggleGroup,
  ToggleGroupItem,
} from '../../components/ui/toggle-group.js';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '../../components/ui/tooltip.js';
import { useDepartmentWorkspace } from '../../hooks/use-department-workspace.js';
import { useIsMobile } from '../../hooks/use-mobile.js';
import { useDepartmentAccess } from '../../lib/access.js';
import { useDepartmentApi, useLoad, type JobTitle } from '../../lib/api.js';
import { createButtonVariant } from '../../lib/workspace.js';
import { DEPARTMENT_NAMESPACE } from '../../namespace.js';
import {
  holdersText,
  useJobTitleActions,
  type JobTitlesOutletContext,
} from './shared.js';

const STATUSES = ['all', 'enabled', 'disabled'] as const;

export function JobTitlesView(): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const access = useDepartmentAccess();
  const api = useDepartmentApi();
  const navigate = useNavigate();
  const location = useLocation();
  const mobile = useIsMobile();
  const { createButton } = useDepartmentWorkspace();
  const [params, setParams] = useSearchParams();
  const statusParam = params.get('status');
  const status = STATUSES.includes(statusParam as (typeof STATUSES)[number])
    ? (statusParam as (typeof STATUSES)[number])
    : 'all';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const pageSize = parsePageSize(params.get('pageSize'));
  const [searchText, setSearchText] = useState(params.get('q') ?? '');
  const [search, setSearch] = useState(searchText.trim());
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchText.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchText]);
  const update = useCallback(
    (changes: Record<string, string | null>) =>
      setParams((current) => {
        const next = new URLSearchParams(current);
        for (const [key, value] of Object.entries(changes))
          if (value === null) next.delete(key);
          else next.set(key, value);
        return next;
      }),
    [setParams],
  );
  const list = useLoad(
    () =>
      api.jobTitles({
        page,
        pageSize,
        status: status === 'all' ? undefined : status,
        search: search || undefined,
      }),
    JSON.stringify([page, pageSize, status, search]),
    { enabled: access.read },
  );
  const reload = list.reload;
  const refreshLabel = t('common.refresh');
  const headerActions = useMemo(
    () =>
      access.read ? (
        <RefreshButton
          label={refreshLabel}
          refreshing={list.loading}
          onRefresh={reload}
        />
      ) : null,
    [access.read, refreshLabel, list.loading, reload],
  );
  useDepartmentFrameActions(headerActions);
  const actions = useJobTitleActions(reload);
  const [sheetFor, setSheetFor] = useState<JobTitle | null>(null);
  const counts = list.data?.meta.counts;
  // The last counts that arrived, kept while a search, a filter or a reload loads, so the page decides between the
  // empty box and the list from known data instead of showing the list's toolbar before the first answer.
  const [knownCounts, setKnownCounts] = useState(counts);
  if (counts && counts !== knownCounts) setKnownCounts(counts);
  if (!access.loading && !access.read) return <NoAccess />;
  const rows = list.data?.data ?? [];
  const outlet: JobTitlesOutletContext = { reload, rows };
  const open = (pathname: string) =>
    void navigate({ pathname, search: location.search });
  const add = access.manage ? (
    <Button
      variant={createButtonVariant(createButton, 'default')}
      onClick={() => open('new')}
      aria-label={t('jobTitle.add')}
      className={cn(
        mobile &&
          'shrink-0 max-sm:size-8 max-sm:px-0 max-sm:has-data-[icon=inline-start]:pl-0 max-sm:has-data-[icon=inline-end]:pr-0',
      )}
    >
      <PlusIcon aria-hidden='true' />
      <span className={cn(mobile && 'max-sm:sr-only')}>
        {t('jobTitle.add')}
      </span>
    </Button>
  ) : null;
  const searching = search.length > 0 || status !== 'all';
  const clearFilters = () => {
    setSearchText('');
    setSearch('');
    update({ q: null, status: null, page: null });
  };
  const failed = (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>{t('common.loadFailed')}</EmptyTitle>
        <Button variant='outline' onClick={list.reload}>
          {t('common.retry')}
        </Button>
      </EmptyHeader>
    </Empty>
  );
  const empty = (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>
          {searching ? t('jobTitle.noMatches') : t('empty.noJobTitles')}
        </EmptyTitle>
      </EmptyHeader>
      {searching ? (
        <EmptyContent>
          <Button variant='outline' onClick={clearFilters}>
            {t('jobTitle.clearFilters')}
          </Button>
        </EmptyContent>
      ) : null}
    </Empty>
  );
  // Both layouts render the same search box and status filter, so a condition set at one width stays visible and
  // clearable at the other.
  const searchBox = (
    <InputGroup className={cn(mobile ? 'flex-1' : 'w-64')}>
      <InputGroupAddon>
        <SearchIcon />
      </InputGroupAddon>
      <InputGroupInput
        type='search'
        value={searchText}
        onChange={(event) => {
          setSearchText(event.target.value);
          update({ page: null });
        }}
        placeholder={t('jobTitle.searchName')}
        aria-label={t('jobTitle.searchName')}
      />
    </InputGroup>
  );
  const statusFilter = (
    <ToggleGroup
      aria-label={t('jobTitle.statusFilter')}
      value={[status]}
      onValueChange={(next: string[]) => {
        if (next[0])
          update({
            status: next[0] === 'all' ? null : next[0],
            page: null,
          });
      }}
      variant='outline'
      className={cn('rounded-lg bg-muted p-0.5', mobile && 'w-full')}
    >
      {STATUSES.map((key) => (
        <ToggleGroupItem
          key={key}
          value={key}
          className={cn(
            'h-7 border-0 data-pressed:bg-background data-pressed:shadow-sm',
            mobile ? 'flex-1' : 'px-3',
          )}
        >
          {t(`jobTitle.filter.${key}`)}
          <span className='ms-1 text-xs text-muted-foreground'>
            {counts?.[key] ?? ''}
          </span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
  const deleteButton = (jobTitle: JobTitle) =>
    jobTitle.everUsed ? (
      <Tooltip>
        <TooltipTrigger
          render={
            <span tabIndex={0} className='inline-flex'>
              <Button
                variant='ghost'
                size='sm'
                disabled
                aria-label={t('jobTitle.deleteOf', { name: jobTitle.name })}
              >
                {t('common.delete')}
              </Button>
            </span>
          }
        />
        <TooltipContent>{t('jobTitle.inUse')}</TooltipContent>
      </Tooltip>
    ) : (
      <Button
        variant='ghost'
        size='sm'
        className='text-destructive'
        aria-label={t('jobTitle.deleteOf', { name: jobTitle.name })}
        onClick={() => void actions.remove(jobTitle)}
      >
        {t('common.delete')}
      </Button>
    );
  const pager = list.data ? (
    <Pager
      unit='jobTitles'
      total={list.data.meta.total}
      page={page}
      pageSize={pageSize}
      onPage={(next) => update({ page: next === 1 ? null : String(next) })}
      onPageSize={(size) =>
        update({ pageSize: pageSizeParam(size), page: null })
      }
    />
  ) : null;

  // Until the first counts arrive a neutral placeholder shows, so neither the add button nor the empty box flashes. No
  // job title exists at all, whatever the search and status filter: one box offering the first job title replaces the
  // search, the filter and the table. A search or filter without matches keeps the table's own message, and a failed
  // load shows its retry even when the last known counts were empty.
  let layout: ReactElement;
  if (!knownCounts && !list.error)
    layout = <DirectoryLoading label={t('common.loading')} />;
  else if (knownCounts && knownCounts.all === 0 && !list.error)
    layout = (
      <DirectoryEmpty
        icon={<BriefcaseBusinessIcon className='size-5' />}
        title={t('empty.noJobTitles')}
        description={t(
          access.manage ? 'empty.jobTitlesHint' : 'empty.jobTitlesReadOnly',
        )}
        action={
          access.manage ? (
            <Button
              variant={createButtonVariant(createButton, 'default')}
              onClick={() => open('new')}
            >
              <PlusIcon />
              {t('empty.addJobTitle')}
            </Button>
          ) : undefined
        }
      />
    );
  else if (mobile)
    layout = (
      <div className='space-y-3'>
        <div className='flex items-center gap-2'>
          {searchBox}
          <MobileFilterSheet
            title={t('jobTitle.statusFilter')}
            count={status !== 'all' ? 1 : 0}
            clearLabel={t('jobTitle.clearFilters')}
            onClear={clearFilters}
          >
            {statusFilter}
          </MobileFilterSheet>
          {add}
        </div>
        <div className='overflow-hidden rounded-xl border bg-card'>
          {list.error ? (
            failed
          ) : !list.data ? (
            <LoadingRows />
          ) : rows.length === 0 ? (
            empty
          ) : (
            <ul
              aria-label={t('tabs.jobTitles')}
              className={cn('divide-y', list.loading && 'opacity-60')}
            >
              {rows.map((jobTitle) => (
                // ui-component-exception: phone card list of job titles with inline switches, as the design asks; the plugin has no DataTable dependency
                <li key={jobTitle.id}>
                  {/* ui-component-exception: a whole card opens the editor on a phone, as the design asks */}
                  <div
                    role='button'
                    tabIndex={0}
                    onClick={() => open(encodeURIComponent(jobTitle.id))}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter')
                        open(encodeURIComponent(jobTitle.id));
                    }}
                    className='flex items-center gap-2 px-4 py-3 active:bg-muted'
                  >
                    <div className='min-w-0 flex-1'>
                      <p className='flex items-center gap-2 font-medium'>
                        <span className='truncate'>{jobTitle.name}</span>
                        {!jobTitle.enabled ? (
                          <StatusBadge>
                            {t('jobTitle.disabledSuffix')}
                          </StatusBadge>
                        ) : null}
                      </p>
                      <p className='text-sm text-muted-foreground'>
                        {holdersText(t, jobTitle)}
                      </p>
                    </div>
                    {access.manage ? (
                      <span
                        onClick={(event) => event.stopPropagation()}
                        onKeyDown={(event) => event.stopPropagation()}
                        className='flex items-center'
                      >
                        <Switch
                          checked={jobTitle.enabled}
                          aria-label={t('jobTitle.enabledOf', {
                            name: jobTitle.name,
                          })}
                          onCheckedChange={(checked) =>
                            void actions.setEnabled(jobTitle, checked)
                          }
                        />
                        <Button
                          variant='ghost'
                          size='icon'
                          className='text-muted-foreground'
                          aria-label={t('jobTitle.moreOf', {
                            name: jobTitle.name,
                          })}
                          onClick={() => setSheetFor(jobTitle)}
                        >
                          <EllipsisIcon />
                        </Button>
                      </span>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {pager}
        </div>
        <Sheet
          open={sheetFor !== null}
          onOpenChange={(value) => {
            if (!value) setSheetFor(null);
          }}
        >
          <SheetContent
            side='bottom'
            showCloseButton={false}
            className='gap-0 rounded-t-xl p-0'
          >
            <SheetHeader className='border-b px-4 py-3'>
              <SheetTitle className='text-center'>{sheetFor?.name}</SheetTitle>
            </SheetHeader>
            <div className='flex flex-col p-2'>
              <Button
                variant='ghost'
                onClick={() => {
                  const target = sheetFor;
                  setSheetFor(null);
                  if (target) open(encodeURIComponent(target.id));
                }}
              >
                {t('common.edit')}
              </Button>
              {sheetFor?.everUsed ? (
                <div className='px-4 py-2 text-center'>
                  <Button variant='ghost' disabled>
                    {t('common.delete')}
                  </Button>
                  <p className='text-sm text-muted-foreground'>
                    {t('jobTitle.inUseDetail')}
                  </p>
                </div>
              ) : (
                <Button
                  variant='ghost'
                  className='text-destructive'
                  onClick={() => {
                    const target = sheetFor;
                    setSheetFor(null);
                    if (target) void actions.remove(target);
                  }}
                >
                  {t('common.delete')}
                </Button>
              )}
            </div>
            <div className='border-t p-2'>
              <Button
                variant='ghost'
                className='w-full'
                onClick={() => setSheetFor(null)}
              >
                {t('common.cancel')}
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    );
  else
    layout = (
      <div className='space-y-4'>
        <div className='flex flex-wrap items-center gap-2'>
          {searchBox}
          {statusFilter}
          <div className='ms-auto'>{add}</div>
        </div>
        {/* Framed like the Users list: the table in its own bordered box, the pager below it. */}
        <section
          aria-label={t('tabs.jobTitles')}
          className='flex flex-col gap-4'
        >
          <div className='overflow-hidden rounded-lg border'>
            {list.error ? (
              failed
            ) : !list.data ? (
              <LoadingRows />
            ) : rows.length === 0 ? (
              empty
            ) : (
              <Table className={cn(list.loading && 'opacity-60')}>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('jobTitle.columns.name')}</TableHead>
                    <TableHead className='w-40'>
                      {t('jobTitle.activeCount')}
                    </TableHead>
                    <TableHead className='w-40'>
                      {t('jobTitle.columns.departments')}
                    </TableHead>
                    <TableHead className='w-48'>
                      {t('jobTitle.columns.status')}
                    </TableHead>
                    <TableHead className='w-40 text-end'>
                      <span className='sr-only'>{t('common.actions')}</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((jobTitle) => (
                    // ui-component-exception: server-paged table whose pager the page owns; the plugin has no DataTable dependency
                    <TableRow key={jobTitle.id}>
                      <TableCell>{jobTitle.name}</TableCell>
                      <TableCell>
                        {t('jobTitle.peopleCount', {
                          count: jobTitle.activeCount,
                        })}
                      </TableCell>
                      <TableCell>{jobTitle.departmentCount}</TableCell>
                      <TableCell>
                        <label className='inline-flex items-center gap-2'>
                          <Switch
                            checked={jobTitle.enabled}
                            disabled={!access.manage}
                            aria-label={t('jobTitle.enabledOf', {
                              name: jobTitle.name,
                            })}
                            onCheckedChange={(checked) =>
                              void actions.setEnabled(jobTitle, checked)
                            }
                          />
                          {jobTitle.enabled
                            ? t('jobTitle.status.enabled')
                            : t('jobTitle.status.disabled')}
                        </label>
                      </TableCell>
                      <TableCell className='text-end'>
                        <Button
                          variant='ghost'
                          size='sm'
                          aria-label={t(
                            access.manage
                              ? 'jobTitle.editOf'
                              : 'jobTitle.viewOf',
                            { name: jobTitle.name },
                          )}
                          onClick={() => open(encodeURIComponent(jobTitle.id))}
                        >
                          {access.manage ? t('common.edit') : t('common.view')}
                        </Button>
                        {access.manage ? deleteButton(jobTitle) : null}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
          {pager}
        </section>
      </div>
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
