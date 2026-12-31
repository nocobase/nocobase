import { useApprovalSlots, type AdminQueue } from '../../extensions/slots.js';
/**
 * The approvals table (ui.md 5.15), shared by approval management's approvals tab and an approval's documents tab
 * (5.11). One toolbar holds the tabs with their counts (in flight, returned, finished, all and, for administrators with
 * `documents/manage`, the queues installed extensions add at `?status=<box>`), the search
 * over the number, the title and the applicant, the approval and version filters and the order. A desktop shows a table by
 * page; a phone shows cards with "load more" and moves the filters into a bottom sheet. The state lives in the URL, so
 * going back from a document's page restores the view.
 */
import {
  ListEmpty,
  ListNoResults,
  useFirstLoadFailure,
} from '@nocobase/app-client';
import {
  useInfiniteQuery,
  useQuery,
  type InfiniteData,
  type UseInfiniteQueryResult,
} from '@tanstack/react-query';
import { cn } from 'cn';
import { ChevronRight, Clock, FileText, Filter, Search } from 'lucide-react';
import {
  useEffect,
  useMemo,
  useState,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';

import { ApprovalMark } from '#components/approval-mark';
import { People } from '#components/person-name';
import { StatusBadge } from '#components/status-badge';
import { Button } from '#components/ui/button';
import { Input } from '#components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#components/ui/select';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from '#components/ui/drawer';
import { Skeleton } from '#components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '#components/ui/tabs';
import { useApprovalApi } from '#hooks/use-approval-api';
import { useFlowAccess } from '#hooks/use-flow-access';
import { useManagementApi } from '#hooks/use-management-api';
import { useIsMobile } from '#hooks/use-mobile';
import { useTaskCounts } from '#hooks/use-task-counts';
import { formatTime, formatWaited, olderThan } from '#lib/format';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import { documentStatusKey } from '../../../shared/document-status.js';
import type {
  ApprovalDocumentSummary,
  ApprovalTaskListItem,
  DocumentCounts,
  DocumentPage,
  DocumentSort,
} from '../../../shared/views.js';
import { ListLoadFailed, ListRefreshFailed } from './list-states.js';
import { adminDocumentPagePath } from './paths.js';
import type { DocumentLinkState } from '../center/shared.js';
import {
  ADMIN_DOCUMENTS_QUERY_KEY,
  DOCUMENT_TABS,
  sortsOf,
  statusesOf,
  type DocumentTab,
} from './documents-tabs.js';

const ALL = '__all__';

const PAGE_SIZE = 20;
const ATTENTION_PAGE_SIZE = 5;
/** In flight longer than this reads as late. */
const LATE_AFTER = 3 * 24 * 60 * 60 * 1000;

const LIVE = new Set(['running', 'returned']);

function isPlainLeftClick(event: MouseEvent): boolean {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

type Update = (next: Record<string, string | undefined>) => void;

interface View {
  readonly tab: DocumentTab;
  readonly sort: DocumentSort;
  readonly approvalKey: string;
  readonly versionNo: number | undefined;
  readonly q: string;
  readonly page: number;
  /** The approval filter is fixed (an approval's documents tab). */
  readonly fixed: boolean;
  /** The extension queue the page shows instead of documents (`?status=<box>`). */
  readonly queue: AdminQueue | undefined;
}

export function DocumentsTable({
  approvalKey: fixedKey,
  actions,
}: {
  /** Set on an approval's documents tab: the approval filter is fixed and the version filter always shows. */
  approvalKey?: string;
  /** Ends the toolbar on a desktop, such as "open in documents management". */
  actions?: ReactNode;
}): ReactElement {
  const access = useFlowAccess();
  const { adminQueues } = useApprovalSlots();
  const api = useApprovalApi();
  const { t, i18n } = useApprovalFlowsTranslation();
  const mobile = useIsMobile();
  const [search, setSearch] = useSearchParams();
  const requested = search.get('state') as DocumentTab | null;
  const tab: DocumentTab =
    requested && DOCUMENT_TABS.includes(requested) ? requested : 'running';
  const sorts = sortsOf(tab);
  const requestedSort = search.get('sort') as DocumentSort | null;
  const view: View = {
    tab,
    sort:
      requestedSort && sorts.includes(requestedSort) ? requestedSort : sorts[0],
    approvalKey: fixedKey ?? search.get('approval') ?? '',
    versionNo: Number(search.get('docVersion')) || undefined,
    q: search.get('q') ?? '',
    page: mobile ? 1 : Math.max(1, Number(search.get('page')) || 1),
    fixed: fixedKey !== undefined,
    queue: adminQueues.find(
      (queue) =>
        queue.box === search.get('status') &&
        (access.manage || (access.documents && queue.visibleToViewers)),
    ),
  };
  const update: Update = (next) => {
    const params = new URLSearchParams(search);
    for (const [name, value] of Object.entries(next))
      if (value) params.set(name, value);
      else params.delete(name);
    if (!('page' in next)) params.delete('page');
    setSearch(params, { replace: true });
  };
  const status = statusesOf(tab);
  const query = useInfiniteQuery({
    queryKey: [
      ...ADMIN_DOCUMENTS_QUERY_KEY,
      i18n.language,
      tab,
      view.sort,
      view.approvalKey,
      view.versionNo,
      view.q,
      mobile ? 'more' : view.page,
    ],
    initialPageParam: view.page,
    queryFn: ({ pageParam }) =>
      api.documents({
        locale: i18n.language,
        page: pageParam,
        pageSize: PAGE_SIZE,
        sort: view.sort,
        ...(status ? { status } : {}),
        ...(view.approvalKey ? { approvalKey: view.approvalKey } : {}),
        ...(view.versionNo ? { versionNo: view.versionNo } : {}),
        ...(view.q ? { q: view.q } : {}),
      }),
    getNextPageParam: (last) =>
      last.meta.page * last.meta.pageSize < last.meta.total
        ? last.meta.page + 1
        : undefined,
    placeholderData: (previous) => previous,
  });
  const counts = query.data?.pages[0]?.meta.counts;
  return (
    <div className='flex flex-col gap-3'>
      <Toolbar
        view={view}
        counts={counts}
        sorts={sorts}
        actions={actions}
        onChange={update}
      />
      {view.queue ? (
        <QueueList
          queue={view.queue}
          approvalKey={view.approvalKey}
          fixed={view.fixed}
        />
      ) : (
        <>
          {query.isError && query.data ? (
            <ListRefreshFailed
              title={t('center.list.failed')}
              error={query.error}
              retry={() => void query.refetch()}
              retrying={query.isFetching}
            />
          ) : null}
          <DocumentList
            view={view}
            query={query}
            onChange={update}
            onPage={(next) => update({ page: next > 1 ? String(next) : '' })}
          />
        </>
      )}
    </div>
  );
}

function useOpenDocument(): (
  documentId: string,
  op?: DocumentLinkState['op'],
) => void {
  const navigate = useNavigate();
  const location = useLocation();
  return (documentId, op) => {
    const state: DocumentLinkState = {
      from: `${location.pathname}${location.search}`,
      ...(op ? { op } : {}),
    };
    void navigate(adminDocumentPagePath(documentId), { state });
  };
}

/** "Approval, #no, applicant submitted at", without the approval on its own tab. */
function subline(
  t: ReturnType<typeof useApprovalFlowsTranslation>['t'],
  locale: string,
  document: ApprovalDocumentSummary,
  { approval, applicant }: { approval: boolean; applicant: boolean },
): string {
  return [
    approval ? document.name : null,
    document.documentNo,
    document.refKey ? document.refKey : null,
    document.startedAt
      ? applicant && document.initiator
        ? t('admin.documents.submittedBy', {
            name: document.initiator.nickname,
            time: formatTime(document.startedAt, locale).text,
          })
        : t('admin.documents.submittedAt', {
            time: formatTime(document.startedAt, locale).text,
          })
      : null,
  ]
    .filter(Boolean)
    .join(t('center.flow.separator'));
}

// --- Waiting for a handler -------------------------------------------------------------------------------------------

interface QueueListProps {
  readonly approvalKey: string;
  readonly fixed: boolean;
}

function QueueList({
  queue,
  ...props
}: QueueListProps & { queue: AdminQueue }): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const mobile = useIsMobile();
  const open = useOpenDocument();
  return queue.list ? (
    <queue.list
      {...props}
      mobile={mobile}
      open={(documentId) => open(documentId)}
      formatWaited={(since) => formatWaited(t, since)}
    />
  ) : (
    <TaskQueue {...props} queue={queue} />
  );
}

function TaskQueue({
  queue,
  approvalKey,
  fixed,
}: QueueListProps & {
  queue: Extract<AdminQueue, { list?: undefined }>;
}): ReactElement | null {
  const { t, i18n } = useApprovalFlowsTranslation();
  const api = useApprovalApi();
  const counts = useTaskCounts();
  const Queue = queue.render;
  const mobile = useIsMobile();
  const open = useOpenDocument();
  const query = useInfiniteQuery({
    queryKey: [...ADMIN_DOCUMENTS_QUERY_KEY, queue.box, approvalKey],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      api.tasks({
        box: queue.box,
        pageSize: ATTENTION_PAGE_SIZE,
        ...(pageParam ? { pageToken: pageParam } : {}),
        ...(approvalKey ? { approvalKey } : {}),
      }),
    getNextPageParam: (last) => last.meta.nextPageToken,
  });
  const items: ApprovalTaskListItem[] =
    query.data?.pages.flatMap((entry) => entry.data) ?? [];
  const failure = useFirstLoadFailure(query, `${queue.box}\n${approvalKey}`);
  if (failure)
    return (
      <ListLoadFailed
        title={t('center.list.failed')}
        error={failure.error}
        retry={failure.retry}
        retrying={failure.retrying}
      />
    );
  if (query.isPending) return <Loading />;

  const total = approvalKey
    ? items.length
    : Math.max(items.length, counts?.[queue.box] ?? 0);
  const more = query.hasNextPage ? (
    <Button
      variant='ghost'
      size='sm'
      className='self-center'
      disabled={query.isFetchingNextPage}
      onClick={() => void query.fetchNextPage()}
    >
      {t('center.list.loadMore')}
    </Button>
  ) : null;
  return (
    <>
      {query.isError ? (
        <ListRefreshFailed
          title={t('center.list.failed')}
          error={query.error}
          retry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : null}
      <Queue
        items={items}
        open={open}
        fixed={fixed}
        mobile={mobile}
        total={total}
        more={more}
        hasMore={query.hasNextPage}
        filtered={!!approvalKey}
        subline={(document, parts) =>
          subline(t, i18n.language, document, parts)
        }
        formatWaited={(since) => formatWaited(t, since)}
      />
    </>
  );
}

// --- Toolbar ---------------------------------------------------------------------------------------------------------

/**
 * The approval and version filters. Their options are read from approval management, which needs
 * `approvalFlows.flows/view`: without it the filters are not offered and nothing is requested.
 */
function useFilterOptions(view: View): {
  /** Whether the approval and version filters are offered. */
  filterable: boolean;
  approvals: { value: string; label: string }[];
  versions: { value: string; label: string }[];
} {
  const { t } = useApprovalFlowsTranslation();
  const management = useManagementApi();
  const filterable = useFlowAccess().view;
  const flows = useQuery({
    queryKey: ['approvalFlows', 'list'],
    queryFn: () => management.list(),
    enabled: filterable && !view.fixed,
  });
  const versions = useQuery({
    queryKey: ['approvalFlows', 'versions', view.approvalKey, 'all'],
    queryFn: () => management.versions(view.approvalKey, { pageSize: 100 }),
    enabled: filterable && Boolean(view.approvalKey),
  });
  return useMemo(
    () => ({
      filterable,
      approvals: [
        { value: ALL, label: t('center.filters.allApprovals') },
        ...(flows.data?.flows ?? []).map((flow) => ({
          value: flow.key,
          label: flow.name,
        })),
      ],
      versions: [
        { value: ALL, label: t('admin.documents.allVersions') },
        ...(versions.data?.data ?? []).map((version) => ({
          value: String(version.no),
          label: `V${version.no}`,
        })),
      ],
    }),
    [filterable, flows.data, versions.data, t],
  );
}

/** The search box: it follows the URL and writes back 300 ms after typing stops. */
function SearchBox({
  q,
  onChange,
  className,
}: {
  q: string;
  onChange: Update;
  className?: string;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const [text, setText] = useState(q);
  const [shownQ, setShownQ] = useState(q);
  if (shownQ !== q) {
    setShownQ(q);
    setText(q);
  }
  useEffect(() => {
    if (text.trim() === q) return undefined;
    const timer = setTimeout(() => onChange({ q: text.trim() }), 300);
    return () => clearTimeout(timer);
  }, [text, q, onChange]);
  return (
    <div className={cn('relative', className)}>
      <Search
        aria-hidden
        className='pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground'
      />
      <Input
        type='search'
        className='pl-8'
        value={text}
        placeholder={t('admin.documents.search')}
        aria-label={t('admin.documents.search')}
        onChange={(event) => setText(event.target.value)}
      />
    </div>
  );
}

function Toolbar({
  view,
  counts,
  sorts,
  actions,
  onChange,
}: {
  view: View;
  counts: DocumentCounts | undefined;
  sorts: readonly DocumentSort[];
  actions: ReactNode;
  onChange: Update;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const mobile = useIsMobile();
  const options = useFilterOptions(view);
  const access = useFlowAccess();
  const { adminQueues } = useApprovalSlots();
  const queues = adminQueues.filter(
    (queue) => access.manage || (access.documents && queue.visibleToViewers),
  );
  const taskCounts = useTaskCounts();
  const tabs = (
    <Tabs
      value={view.queue ? view.queue.box : view.tab}
      onValueChange={(value) =>
        onChange(
          queues.some((queue) => queue.box === value)
            ? { status: String(value), state: undefined, sort: undefined }
            : {
                status: undefined,
                state: value === 'running' ? undefined : String(value),
                sort: undefined,
              },
        )
      }
    >
      <TabsList>
        {DOCUMENT_TABS.map((entry) => (
          <TabsTrigger key={entry} value={entry} className='px-2.5'>
            {t(`admin.documents.tabs.${entry}`)}
            {counts ? (
              <span className='text-xs font-normal text-muted-foreground tabular-nums'>
                {counts[entry]}
              </span>
            ) : null}
          </TabsTrigger>
        ))}
        {queues.map((queue) => (
          <TabsTrigger key={queue.box} value={queue.box} className='px-2.5'>
            {queue.label}
            {taskCounts?.[queue.box] ? (
              <span className='text-xs font-normal text-destructive tabular-nums'>
                {taskCounts[queue.box]}
              </span>
            ) : null}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
  // Queue tasks filter by approval only.
  if (view.queue)
    return (
      <div className='flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between'>
        <div className='-mx-4 overflow-x-auto px-4 xl:mx-0 xl:px-0'>{tabs}</div>
        {(!view.fixed && options.filterable) || actions ? (
          <div className='flex flex-wrap items-center gap-2'>
            {view.fixed || !options.filterable ? null : (
              <Select
                items={options.approvals}
                value={view.approvalKey || ALL}
                onValueChange={(value) =>
                  onChange({
                    approval:
                      value && value !== ALL ? String(value) : undefined,
                  })
                }
              >
                <SelectTrigger
                  className='w-fit min-w-40 max-w-full'
                  aria-label={t('center.filters.approval')}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {options.approvals.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {actions}
          </div>
        ) : null}
      </div>
    );
  if (mobile)
    return (
      <>
        <div className='-mx-4 overflow-x-auto px-4'>{tabs}</div>
        <div className='flex gap-2'>
          <SearchBox q={view.q} onChange={onChange} className='flex-1' />
          <FilterSheet
            view={view}
            sorts={sorts}
            options={options}
            onChange={onChange}
          />
          {actions}
        </div>
      </>
    );
  const sortItems = sorts.map((sort) => ({
    value: sort,
    label: t(`admin.documents.sort.${sort}`),
  }));
  return (
    <div className='flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between'>
      {tabs}
      <div className='flex flex-wrap items-center gap-2'>
        <SearchBox
          q={view.q}
          onChange={onChange}
          className='min-w-48 flex-1 sm:w-60 sm:flex-none'
        />
        {view.fixed || !options.filterable ? null : (
          <Select
            items={options.approvals}
            value={view.approvalKey || ALL}
            onValueChange={(value) =>
              onChange({
                approval: value && value !== ALL ? String(value) : undefined,
                docVersion: undefined,
              })
            }
          >
            <SelectTrigger
              className='w-fit min-w-40 max-w-full'
              aria-label={t('center.filters.approval')}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {options.approvals.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        {view.approvalKey && options.filterable ? (
          <Select
            items={options.versions}
            value={view.versionNo ? String(view.versionNo) : ALL}
            onValueChange={(value) =>
              onChange({
                docVersion: value && value !== ALL ? String(value) : undefined,
              })
            }
          >
            <SelectTrigger
              className='w-fit min-w-32 max-w-full'
              aria-label={t('admin.documents.version')}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {options.versions.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
        <Select
          items={sortItems}
          value={view.sort}
          onValueChange={(value) =>
            onChange({
              sort: value && value !== sorts[0] ? String(value) : undefined,
            })
          }
        >
          <SelectTrigger
            className='w-fit min-w-36 max-w-full'
            aria-label={t('admin.documents.sort.label')}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {sortItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {actions}
      </div>
    </div>
  );
}

/** A phone's filters (ui.md 4.5): the approval, the version and the order as chips in a bottom sheet. */
function FilterSheet({
  view,
  sorts,
  options,
  onChange,
}: {
  view: View;
  sorts: readonly DocumentSort[];
  options: ReturnType<typeof useFilterOptions>;
  onChange: Update;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const [open, setOpen] = useState(false);
  const active =
    (view.fixed || !view.approvalKey ? 0 : 1) +
    (view.versionNo ? 1 : 0) +
    (view.sort !== sorts[0] ? 1 : 0);
  const chips = (
    label: string,
    items: readonly { value: string; label: string }[],
    value: string,
    pick: (value: string) => void,
  ) => (
    <div className='flex flex-col gap-2'>
      <div className='text-sm font-medium'>{label}</div>
      <div className='flex flex-wrap gap-1.5'>
        {items.map((item) => (
          <Button
            key={item.value}
            size='sm'
            variant={item.value === value ? 'default' : 'outline'}
            aria-pressed={item.value === value}
            onClick={() => pick(item.value)}
          >
            {item.label}
          </Button>
        ))}
      </div>
    </div>
  );
  return (
    <>
      <Button
        variant='outline'
        size='icon'
        className='relative shrink-0'
        aria-label={
          active > 0
            ? `${t('admin.documents.filters')} (${active})`
            : t('admin.documents.filters')
        }
        onClick={() => setOpen(true)}
      >
        <Filter aria-hidden='true' />
        {active ? (
          <span
            aria-hidden='true'
            className='absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground tabular-nums'
          >
            {active}
          </span>
        ) : null}
      </Button>
      <Drawer swipeDirection='down' open={open} onOpenChange={setOpen}>
        <DrawerContent
          side='bottom'
          showCloseButton={false}
          className='max-h-[calc(100dvh-2rem)] gap-0 rounded-t-2xl'
        >
          <DrawerHeader className='items-center pt-3 pb-4 text-center'>
            <DrawerTitle className='font-heading text-base font-semibold text-foreground'>
              {t('admin.documents.filters')}
            </DrawerTitle>
          </DrawerHeader>
          <div className='flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-5'>
            {view.fixed || !options.filterable
              ? null
              : chips(
                  t('center.filters.approval'),
                  options.approvals,
                  view.approvalKey || ALL,
                  (value) =>
                    onChange({
                      approval: value !== ALL ? value : undefined,
                      docVersion: undefined,
                    }),
                )}
            {view.approvalKey && options.filterable
              ? chips(
                  t('admin.documents.version'),
                  options.versions,
                  view.versionNo ? String(view.versionNo) : ALL,
                  (value) =>
                    onChange({
                      docVersion: value !== ALL ? value : undefined,
                    }),
                )
              : null}
            {chips(
              t('admin.documents.sort.label'),
              sorts.map((sort) => ({
                value: sort,
                label: t(`admin.documents.sort.${sort}`),
              })),
              view.sort,
              (value) =>
                onChange({ sort: value !== sorts[0] ? value : undefined }),
            )}
          </div>
          <div className='grid shrink-0 grid-cols-2 gap-3 px-4 pt-2 pb-4'>
            <Button
              type='button'
              variant='outline'
              className='w-full'
              disabled={active === 0}
              onClick={() =>
                onChange({
                  ...(view.fixed ? {} : { approval: undefined }),
                  docVersion: undefined,
                  sort: undefined,
                })
              }
            >
              {t('admin.documents.resetFilters')}
            </Button>
            <Button
              type='button'
              className='w-full'
              onClick={() => setOpen(false)}
            >
              {t('admin.documents.done')}
            </Button>
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}

// --- The list --------------------------------------------------------------------------------------------------------

function Loading(): ReactElement {
  return (
    <div className='space-y-2' aria-busy>
      {[0, 1, 2].map((index) => (
        <Skeleton key={index} className='h-12' />
      ))}
    </div>
  );
}

/** Where a document in flight is and who holds it; red when nobody can. */
function Where({
  document,
  compact = false,
}: {
  document: ApprovalDocumentSummary;
  compact?: boolean;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const node =
    document.status === 'returned'
      ? t('admin.documents.returnedNode')
      : (document.currentNodeName ?? '—');
  const people = document.unassigned ? (
    <span className='text-destructive'>{t('admin.documents.noAssignee')}</span>
  ) : document.status === 'returned' ? (
    document.initiator ? (
      <People people={[document.initiator]} />
    ) : null
  ) : document.assignees?.length ? (
    <People people={document.assignees} />
  ) : null;
  if (compact)
    return (
      <span className='min-w-0 truncate'>
        {node}
        {people ? <>, {people}</> : null}
      </span>
    );
  return (
    <>
      <div className='truncate'>{node}</div>
      {people ? (
        <div className='truncate text-xs text-muted-foreground'>{people}</div>
      ) : null}
    </>
  );
}

/** How long a document in flight has waited: amber after three days, red when nobody can handle it. */
function Waited({
  document,
  icon = false,
}: {
  document: ApprovalDocumentSummary;
  icon?: boolean;
}): ReactElement | null {
  const { t, i18n } = useApprovalFlowsTranslation();
  const since =
    document.waitingSince ?? document.lastActionAt ?? document.startedAt;
  if (!LIVE.has(document.status) || !since) return null;
  const late = olderThan(since, LATE_AFTER);
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 tabular-nums',
        document.unassigned
          ? 'text-destructive'
          : late
            ? 'text-(--status-warning)'
            : 'text-muted-foreground',
      )}
      title={formatTime(since, i18n.language).title}
    >
      {icon ? <Clock aria-hidden className='size-3.5' /> : null}
      {formatWaited(t, since)}
    </span>
  );
}

function DocumentList({
  view,
  query,
  onChange,
  onPage,
}: {
  view: View;
  query: UseInfiniteQueryResult<InfiniteData<DocumentPage>>;
  onChange: Update;
  onPage: (page: number) => void;
}): ReactElement {
  const { t, i18n } = useApprovalFlowsTranslation();
  const mobile = useIsMobile();
  const open = useOpenDocument();
  const failure = useFirstLoadFailure(
    query,
    [view.tab, view.sort, view.approvalKey, view.versionNo, view.q].join('\n'),
  );
  if (failure)
    return (
      <ListLoadFailed
        title={t('center.list.failed')}
        error={failure.error}
        retry={failure.retry}
        retrying={failure.retrying}
      />
    );
  if (!query.data) return <Loading />;
  const first = query.data.pages[0];
  const data = mobile
    ? query.data.pages.flatMap((entry) => entry.data)
    : first.data;
  const { meta } = first;
  const filtered = Boolean(
    (!view.fixed && view.approvalKey) || view.versionNo || view.q,
  );
  if (!data.length && view.page === 1)
    return filtered ? (
      <ListNoResults
        title={t('admin.documents.noMatches')}
        description={
          view.tab === 'all' ? (
            t('admin.documents.noMatchesHintAll')
          ) : (
            <>
              {t('admin.documents.noMatchesHint', {
                tab: t(`admin.documents.tabs.${view.tab}`),
              })}{' '}
              <Button
                variant='link'
                className='h-auto p-0'
                onClick={() => onChange({ state: 'all', sort: undefined })}
              >
                {t('admin.documents.showAll')}
              </Button>
            </>
          )
        }
        onClear={() =>
          onChange({
            q: undefined,
            docVersion: undefined,
            ...(view.fixed ? {} : { approval: undefined }),
          })
        }
      />
    ) : view.tab === 'all' ? (
      <ListEmpty
        icon={<FileText />}
        title={t('admin.documents.empty.all')}
        description={t('admin.documents.emptyAllHint')}
      />
    ) : (
      // A tab is a condition too: nothing in it says nothing about the other tabs.
      <ListNoResults
        icon={<FileText />}
        title={t(`admin.documents.empty.${view.tab}`)}
        description={t('admin.documents.emptyHint', {
          tab: t('admin.documents.tabs.all'),
        })}
      />
    );
  const busy = query.isFetching && !query.isFetchingNextPage;
  if (mobile)
    return (
      <div className={cn('flex flex-col gap-2', busy && 'opacity-70')}>
        <ul className='flex flex-col gap-2'>
          {data.map((document) => {
            const live = LIVE.has(document.status);
            return (
              <li key={document.id}>
                <button
                  type='button'
                  className='flex w-full flex-col gap-1 rounded-lg border bg-card p-3 text-left text-sm'
                  onClick={() => open(document.id)}
                >
                  <span className='flex items-start justify-between gap-2'>
                    <span className='min-w-0 truncate font-medium'>
                      {document.title}
                    </span>
                    <StatusBadge status={documentStatusKey(document)} />
                  </span>
                  <span className='flex items-center gap-2 text-xs text-muted-foreground'>
                    <span className='min-w-0 flex-1 truncate'>
                      {subline(t, i18n.language, document, {
                        approval: !view.fixed,
                        applicant: true,
                      })}
                    </span>
                    {document.versionNo ? (
                      <span className='shrink-0 tabular-nums'>
                        V{document.versionNo}
                      </span>
                    ) : null}
                  </span>
                  <span className='flex items-center gap-2 text-xs'>
                    {live ? (
                      <>
                        <Where document={document} compact />
                        <span className='flex-1' />
                        <Waited document={document} icon />
                      </>
                    ) : (
                      <span className='text-muted-foreground'>
                        {document.endedAt
                          ? t('admin.documents.endedAt', {
                              time: formatTime(document.endedAt, i18n.language)
                                .text,
                            })
                          : null}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {query.hasNextPage ? (
          <Button
            variant='outline'
            disabled={query.isFetchingNextPage}
            onClick={() => void query.fetchNextPage()}
          >
            {t('center.list.loadMore')}
          </Button>
        ) : null}
        <p className='text-center text-xs text-muted-foreground'>
          {t('admin.documents.shown', {
            shown: data.length,
            total: meta.total,
          })}
        </p>
      </div>
    );
  const finished = view.tab === 'finished';
  const pages = Math.max(1, Math.ceil(meta.total / meta.pageSize));
  return (
    <div
      className={cn(
        'overflow-hidden rounded-xl ring-1 ring-foreground/10',
        busy && 'opacity-70',
      )}
    >
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className='pl-4'>
              {t('admin.documents.columns.document')}
            </TableHead>
            <TableHead>{t('admin.documents.columns.applicant')}</TableHead>
            <TableHead>
              {finished
                ? t('admin.documents.columns.result')
                : t('admin.documents.columns.where')}
            </TableHead>
            {finished ? null : (
              <TableHead>{t('admin.documents.columns.waited')}</TableHead>
            )}
            <TableHead>{t('admin.documents.columns.version')}</TableHead>
            <TableHead>{t('admin.documents.columns.status')}</TableHead>
            <TableHead className='w-8' />
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((document) => {
            const live = LIVE.has(document.status);
            const metaText = subline(t, i18n.language, document, {
              approval: !view.fixed,
              applicant: false,
            });
            const href = adminDocumentPagePath(document.id);
            return (
              <TableRow
                key={document.id}
                className='group cursor-pointer'
                onClick={() => open(document.id)}
              >
                <TableCell className='max-w-96 py-3 pl-4'>
                  <div className='flex min-w-0 items-center gap-2.5'>
                    {view.fixed ? null : (
                      <ApprovalMark name={document.name} icon={document.icon} />
                    )}
                    <div className='min-w-0'>
                      <a
                        href={href}
                        title={document.title}
                        className='block truncate font-medium hover:underline'
                        onClick={(event) => {
                          event.stopPropagation();
                          if (isPlainLeftClick(event)) {
                            event.preventDefault();
                            open(document.id);
                          }
                        }}
                      >
                        {document.title}
                      </a>
                      <div
                        title={metaText}
                        className='truncate text-xs text-muted-foreground'
                      >
                        {metaText}
                      </div>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  {document.initiator ? (
                    <People people={[document.initiator]} />
                  ) : (
                    '—'
                  )}
                </TableCell>
                <TableCell className='max-w-64'>
                  {live ? (
                    <Where document={document} />
                  ) : (
                    <span className='text-xs text-muted-foreground tabular-nums'>
                      {document.endedAt
                        ? t('admin.documents.endedAt', {
                            time: formatTime(document.endedAt, i18n.language)
                              .text,
                          })
                        : '—'}
                    </span>
                  )}
                </TableCell>
                {finished ? null : (
                  <TableCell>
                    {live ? (
                      <Waited document={document} />
                    ) : (
                      <span className='text-muted-foreground'>—</span>
                    )}
                  </TableCell>
                )}
                <TableCell className='text-muted-foreground'>
                  {document.versionNo ? `V${document.versionNo}` : '—'}
                </TableCell>
                <TableCell>
                  <StatusBadge status={documentStatusKey(document)} />
                </TableCell>
                <TableCell className='pr-3 text-muted-foreground'>
                  <ChevronRight
                    aria-hidden
                    className='size-4 opacity-0 transition-opacity group-hover:opacity-100'
                  />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <nav
        aria-label={t('center.list.pagination')}
        className='flex flex-wrap items-center gap-2 border-t px-4 py-2 text-xs text-muted-foreground'
      >
        <span className='flex-1'>
          {t('admin.documents.footer', { count: meta.total })}
        </span>
        {pages > 1 ? (
          <div className='flex items-center gap-2'>
            <Button
              variant='outline'
              size='sm'
              disabled={view.page <= 1}
              onClick={() => onPage(view.page - 1)}
            >
              {t('center.list.previous')}
            </Button>
            <span className='tabular-nums'>
              {t('center.list.page', { page: view.page, pages })}
            </span>
            <Button
              variant='outline'
              size='sm'
              disabled={view.page >= pages}
              onClick={() => onPage(view.page + 1)}
            >
              {t('center.list.next')}
            </Button>
          </div>
        ) : null}
      </nav>
    </div>
  );
}
