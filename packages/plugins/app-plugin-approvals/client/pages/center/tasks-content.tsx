/**
 * The todo center (ui.md 4.3), laid out with the task-center-ui block: the sources (waiting, handled, started and
 * copied) with the approvals each holds folded under them, then the selected list. Waiting, handled and copied load by
 * cursor as the list scrolls; "Started by me" pages by number. The source is the path (`/approvals/pending`); the
 * approval and the status tab live in the query. Both searches stay on the page. Tasks nobody was found for are
 * listed in approval management, not here.
 */
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { usePageBreadcrumb } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import type { ApprovalPageAssets as RuntimeModuleAssets } from '../../../shared/views.js';
import { cn } from 'cn';
import {
  ChevronDown,
  CircleCheckBig,
  Inbox,
  Mail,
  Search,
  Send,
} from 'lucide-react';
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
  type SyntheticEvent,
} from 'react';
import {
  Navigate,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router';

import { CopyStatus } from './copy-status.js';
import { ButtonLink } from '#components/button-link';
import { People, Time } from '#components/person-name';
import type { ApprovalClientSlots } from '../../extensions/slots.js';
import { StatusBadge } from '#components/status-badge';
import { Badge } from '#components/ui/badge';
import { Button } from '#components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '#components/ui/empty';
import { Input } from '#components/ui/input';
import { Spinner } from '#components/ui/spinner';
import { useApprovalSlots } from '#extensions/slots';
import {
  TaskCenterLayout,
  TaskList,
  TaskListEmpty,
  TaskListSkeleton,
  TaskPagination,
  TaskSourceNav,
  TaskStatusTabs,
  TaskSummaryFields,
  type TaskBadgeVariant,
  type TaskCardData,
  type TaskCenterIcon,
  type TaskCenterStatusTab,
  type TaskNavSource,
} from '#extensions/nocobase-task-center-ui/index';
import { useApprovalApi } from '#hooks/use-approval-api';
import { useTaskCounts } from '#hooks/use-task-counts';
import { approvalIcon } from '#lib/approval-icons';
import { errorMessage } from '#lib/errors';
import { formatValue } from '#lib/format';
import { useApprovalFlowsTranslation, type Translate } from '#lib/i18n';
import type {
  ApprovalDocumentSummary,
  ApprovalTaskGroups,
  ApprovalTaskListItem,
} from '../../../shared/views.js';
import {
  CENTER_BOXES,
  documentPagePath,
  startPath,
  tasksPath,
  type CenterBox,
} from '../../paths.js';
import {
  MINE_QUERY_KEY,
  TASKS_QUERY_KEY,
  useCopyFocus,
  type DocumentLinkState,
} from './shared.js';

const PAGE_SIZE = 20;

const SOURCE_ICONS: Readonly<Partial<Record<CenterBox, TaskCenterIcon>>> = {
  pending: Inbox,
  done: CircleCheckBig,
  mine: Send,
  cc: Mail,
};

/** The sources whose lists split by status: copies by whether they were read, my documents by whether they ended. */
const STATUS_TABS: Partial<
  Record<CenterBox, Readonly<Record<'pending' | 'closed', string>>>
> = {
  cc: { pending: 'center.statusTabs.unread', closed: 'center.statusTabs.read' },
  mine: {
    pending: 'center.statusTabs.inProgress',
    closed: 'center.statusTabs.finished',
  },
};

const MINE_STATUSES: Readonly<Record<'pending' | 'closed', string>> = {
  pending: 'draft,running,returned',
  closed: 'approved,rejected,withdrawn,terminated',
};

const DOCUMENT_VARIANTS: Readonly<Record<string, TaskBadgeVariant>> = {
  draft: 'outline',
  running: 'secondary',
  returned: 'secondary',
  approved: 'default',
  rejected: 'destructive',
  withdrawn: 'outline',
  terminated: 'outline',
};

const GROUPS_QUERY_KEY = [...TASKS_QUERY_KEY, 'groups'] as const;

const statusTabOf = (value: string | null): TaskCenterStatusTab =>
  value === 'pending' || value === 'closed' ? value : 'all';

export default function ApprovalTasksPage(): ReactElement {
  const approvalClientSlots = useApprovalSlots();
  const { t } = useApprovalFlowsTranslation();
  const { t: tGlobal } = useTranslation();
  const location = useLocation();
  const registeredNavItems = approvalClientSlots.centerNavItems;
  // Each source is its own route, so the box is the path's last segment (`/approvals/done/` included).
  const visibleBoxes = [
    ...new Set([
      ...CENTER_BOXES,
      ...registeredNavItems.map((item) => item.key),
    ]),
  ];
  const box = visibleBoxes.find(
    (value) =>
      location.pathname.replace(/\/+$/, '').split('/').at(-1) === value,
  );
  const [search, setSearch] = useSearchParams();
  const counts = useTaskCounts();
  // The URL holds the source (the path), the approval and the status tab; the two searches stay on the page
  // (`q` and `flows` from older links are dropped on the next change).
  const urlParams = (): URLSearchParams => {
    const params = new URLSearchParams(search);
    params.delete('q');
    params.delete('flows');
    return params;
  };
  const update = (next: Readonly<Record<string, string>>): void => {
    const params = urlParams();
    for (const [name, value] of Object.entries(next))
      if (value) params.set(name, value);
      else params.delete(name);
    setSearch(params, { replace: true });
  };
  const groups = useTaskGroups();
  useRefreshOnCounts(counts);
  useCopyFocus(box === 'cc');
  // The list's search, sent to the server; typed searches never reach the URL or the history.
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  usePageBreadcrumb([{ label: t('nav.center') }]);
  const [navOpen, setNavOpen] = useState(false);
  const navId = useId();
  if (!box) return <Navigate replace to={tasksPath('pending')} />;
  const approvalKey = search.get('approval') ?? '';
  const tabbed = STATUS_TABS[box];
  const status = tabbed ? statusTabOf(search.get('status')) : 'all';

  // Another source clears the approval and the status tab; another approval clears the tab. The searches stay.
  const select = (source: string, subject?: string): void => {
    const params = urlParams();
    params.delete('status');
    if (subject) params.set('approval', subject);
    else params.delete('approval');
    const query = params.toString();
    const extra = registeredNavItems.find((item) => item.key === source);
    void navigate({
      pathname: extra ? extra.path : tasksPath(source as CenterBox),
      search: query ? `?${query}` : '',
    });
  };

  // A registered source names itself, in its own namespace when it gives one.
  const boxLabel = (value: CenterBox): string => {
    const extra = registeredNavItems.find((item) => item.key === value);
    if (!extra) return t(`center.tabs.${value}`);
    return extra.namespace
      ? tGlobal(extra.labelKey, { ns: extra.namespace })
      : t(extra.labelKey);
  };
  const sourceCount = (value: CenterBox): number | undefined => {
    if (value === 'pending') return counts?.pending;
    if (value === 'cc') return counts?.ccUnread;
    return registeredNavItems
      .find((item) => item.key === value)
      ?.badge?.({ ...counts });
  };
  const sources: TaskNavSource[] = visibleBoxes.map((value) => {
    const subjects = (
      !CENTER_BOXES.includes(value)
        ? []
        : (groups?.[value as keyof ApprovalTaskGroups] ?? [])
    ).map((group) => ({
      key: group.approvalKey,
      label: group.name,
      count: group.count,
    }));
    // A link can name an approval the source no longer holds; it still shows, by its key.
    if (
      value === box &&
      approvalKey &&
      !subjects.some((item) => item.key === approvalKey)
    )
      subjects.push({ key: approvalKey, label: approvalKey, count: 0 });
    const extra = registeredNavItems.find((item) => item.key === value);
    return {
      key: value,
      label: boxLabel(value),
      icon: extra?.icon ?? SOURCE_ICONS[value] ?? Inbox,
      count: sourceCount(value),
      ...(value === 'cc' && { countTone: 'muted' as const }),

      ...((value === 'pending' || !CENTER_BOXES.includes(value)) && {
        countTone: 'destructive' as const,
      }),
      subjects,
    };
  });
  // The selected approval, so its name and its own count come from the same entry.
  const subject = approvalKey
    ? sources
        .find((source) => source.key === box)
        ?.subjects.find((item) => item.key === approvalKey)
    : undefined;
  const subjectLabel = subject?.label;
  const from = `${location.pathname}${location.search}`;
  const unreadCount = approvalKey
    ? groups?.cc.find((group) => group.approvalKey === approvalKey)?.count
    : counts?.ccUnread;

  const SourceIcon =
    registeredNavItems.find((item) => item.key === box)?.icon ??
    SOURCE_ICONS[box] ??
    Inbox;
  const listLabel = [boxLabel(box), subjectLabel].filter(Boolean).join(' / ');

  return (
    <div className='flex w-full flex-col gap-4 p-4 md:p-6'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <h1 className='text-xl font-semibold'>{t('nav.center')}</h1>
        <ButtonLink to={startPath()}>{t('center.start.action')}</ButtonLink>
      </div>
      <TaskCenterLayout
        label={listLabel}
        navigation={
          <>
            {/* Below the large breakpoint the list comes first: the navigation, its search included, folds behind a
                button naming the selection, opens on a tap and folds again once a source or an approval is chosen. */}
            <Button
              variant='outline'
              className='w-full justify-between lg:hidden'
              aria-label={[
                boxLabel(box),
                sourceCount(box) || '',
                ...(subjectLabel
                  ? ['/', subjectLabel, subject?.count || '']
                  : []),
              ]
                .filter((part) => part !== '')
                .join(' ')}
              aria-expanded={navOpen}
              aria-controls={navId}
              onClick={() => setNavOpen(!navOpen)}
            >
              {/* Each level shows its own count beside its name, such as "Waiting for me 5 / Expense claim 2";
                  a level without anything to do, or not loaded yet, shows none. */}
              <span className='flex min-w-0 items-center gap-1.5'>
                <SourceIcon aria-hidden className='size-4 shrink-0' />
                <span className='shrink-0'>{boxLabel(box)}</span>
                <MenuCount
                  count={sourceCount(box)}
                  destructive={box === 'pending' || !CENTER_BOXES.includes(box)}
                />
                {subjectLabel ? (
                  <>
                    <span aria-hidden className='text-muted-foreground'>
                      /
                    </span>
                    <span className='truncate'>{subjectLabel}</span>
                    <MenuCount count={subject?.count} />
                  </>
                ) : null}
              </span>
              <ChevronDown
                data-icon='inline-end'
                className={cn('transition-transform', navOpen && 'rotate-180')}
              />
            </Button>
            <div
              id={navId}
              className={cn(!navOpen && 'hidden', 'mt-2 lg:mt-0 lg:block')}
            >
              <TaskSourceNav
                sources={sources}
                source={box}
                subject={approvalKey}
                onSelect={(source, subject) => {
                  setNavOpen(false);
                  select(source, subject);
                }}
              />
            </div>
          </>
        }
      >
        <ListSearch onChange={setQ} />
        {tabbed ? (
          <TaskStatusTabs
            value={status}
            onValueChange={(value) =>
              update({ status: value === 'all' ? '' : value })
            }
            labels={{ pending: t(tabbed.pending), closed: t(tabbed.closed) }}
            {...(box === 'cc' && unreadCount
              ? { counts: { pending: unreadCount } }
              : {})}
          />
        ) : null}
        {box === 'mine' ? (
          <MineList
            key={`${q}|${approvalKey}|${status}`}
            q={q}
            approvalKey={approvalKey}
            status={status}
            from={from}
            onShowAll={() => update({ status: '' })}
          />
        ) : (
          <BoxList
            key={`${box}|${q}|${approvalKey}|${status}`}
            box={box}
            q={q}
            approvalKey={approvalKey}
            status={status}
            from={from}
            onShowAll={() => update({ status: '' })}
          />
        )}
      </TaskCenterLayout>
    </div>
  );
}

function MenuCount({
  count,
  destructive = false,
}: {
  count: number | undefined;
  destructive?: boolean;
}): ReactNode {
  return count ? (
    <Badge
      variant={destructive ? 'destructive' : 'secondary'}
      className='shrink-0 tabular-nums'
    >
      {count}
    </Badge>
  ) : null;
}

/** The approvals under each source; refreshed with the lists when the counts change (`useRefreshOnCounts`). */
function useTaskGroups(): ApprovalTaskGroups | undefined {
  const { i18n } = useApprovalFlowsTranslation();
  const api = useApprovalApi();
  const { data } = useQuery({
    queryKey: [...GROUPS_QUERY_KEY, i18n.language],
    queryFn: () => api.taskGroups(i18n.language),
    refetchOnWindowFocus: 'always',
    refetchOnReconnect: 'always',
  });
  return data;
}

/**
 * The header counts are how a new task, copy, vacant seat or handled task announces itself (polled, and at
 * once on an in-app notification). When they change, the navigation and the open list are read again with their
 * filters, the loaded pages included.
 */
function useRefreshOnCounts(counts: ReturnType<typeof useTaskCounts>): void {
  const queryClient = useQueryClient();
  const revision = counts ? JSON.stringify(counts) : undefined;
  const seen = useRef(revision);
  useEffect(() => {
    if (revision === undefined) return;
    const previous = seen.current;
    seen.current = revision;
    if (previous === undefined || previous === revision) return;
    void queryClient.invalidateQueries({ queryKey: TASKS_QUERY_KEY });
    void queryClient.invalidateQueries({ queryKey: MINE_QUERY_KEY });
  }, [revision, queryClient]);
}

/** The list's own search, by title or number: sent once typing settles for 300 ms. */
function ListSearch({
  onChange,
}: {
  onChange: (value: string) => void;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const [text, setText] = useState('');
  const changeRef = useRef(onChange);
  useLayoutEffect(() => {
    changeRef.current = onChange;
  });
  useEffect(() => {
    const timer = setTimeout(() => changeRef.current(text.trim()), 300);
    return () => clearTimeout(timer);
  }, [text]);
  return (
    <div className='relative'>
      <Search
        aria-hidden
        className='pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground'
      />
      <Input
        type='search'
        className='pl-8'
        value={text}
        placeholder={t('center.filters.search')}
        aria-label={t('center.filters.search')}
        onChange={(event) => setText(event.target.value)}
      />
    </div>
  );
}

function ListError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  return (
    <Empty className='border'>
      <EmptyHeader>
        <EmptyTitle>{t('center.list.failed')}</EmptyTitle>
        <EmptyDescription>{errorMessage(t, error)}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button variant='outline' onClick={retry}>
          {t('center.list.retry')}
        </Button>
      </EmptyContent>
    </Empty>
  );
}

function ListEmpty({
  box,
  status,
  filtered,
  onShowAll,
}: {
  box: CenterBox;
  status: TaskCenterStatusTab;
  filtered: boolean;
  onShowAll: () => void;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const { t: tGlobal } = useTranslation();
  // A registered source words its empty list in its own namespace (`center.empty.<key>`, `center.emptyHint.<key>`).
  const ns = useApprovalSlots().centerNavItems.find(
    (item) => item.key === box,
  )?.namespace;
  const text = (key: string): string => (ns ? tGlobal(key, { ns }) : t(key));
  return (
    <TaskListEmpty
      status={status === 'all' && box === 'pending' ? 'pending' : status}
      title={
        filtered ? t('center.list.noMatches') : text(`center.empty.${box}`)
      }
      description={
        filtered
          ? t('center.emptyHint.filtered')
          : text(`center.emptyHint.${box}`)
      }
      {...(status === 'all' ? {} : { onShowAll })}
    />
  );
}

/** Loads the next page when the end of the list scrolls into view. */
function useLoadMore(onVisible: () => void, enabled: boolean) {
  const ref = useRef<HTMLDivElement | null>(null);
  const callbackRef = useRef(onVisible);
  useLayoutEffect(() => {
    callbackRef.current = onVisible;
  });
  useEffect(() => {
    const node = ref.current;
    if (!node || !enabled || typeof IntersectionObserver === 'undefined')
      return undefined;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) callbackRef.current();
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [enabled]);
  return ref;
}

interface ListCard {
  readonly card: TaskCardData;
  readonly documentId: string;
  readonly ui?: RuntimeModuleAssets | null;
  /** Opens the document with an operation's dialog, such as naming someone for a vacant seat. */
  readonly open?: Pick<DocumentLinkState, 'op' | 'taskId'>;
}

/**
 * Opens a card's document with the list as where to return to, and fetches the page it opens on ahead while the card
 * is hovered or focused (package.md 6.3).
 */
function useCardLinks(cards: readonly ListCard[], state: DocumentLinkState) {
  const approvalClientSlots = useApprovalSlots();
  const navigate = useNavigate();
  const byId = new Map(cards.map((item) => [item.card.id, item]));
  const itemOf = (event: SyntheticEvent): ListCard | undefined => {
    const id = (event.target as Element | null)
      ?.closest?.('[data-task]')
      ?.getAttribute('data-task');
    return id ? byId.get(id) : undefined;
  };
  const preload = (event: SyntheticEvent): void => {
    const ui = itemOf(event)?.ui;
    if (ui) for (const preload of approvalClientSlots.preload) preload(ui);
  };
  return {
    open: (card: TaskCardData): void => {
      const item = byId.get(card.id);
      if (item)
        void navigate(documentPagePath(item.documentId), {
          state: { ...state, ...item.open },
        });
    },
    handlers: { onPointerOver: preload, onFocusCapture: preload },
  };
}

function documentStatus(
  t: Translate,
  document: ApprovalDocumentSummary,
): { statusLabel: string; statusVariant: TaskBadgeVariant } {
  // The badge stays short so a phone keeps the title; the current step is in the summary.
  return {
    statusLabel: t(`center.status.${document.status}`, {
      defaultValue: document.status,
    }),
    statusVariant: DOCUMENT_VARIANTS[document.status] ?? 'outline',
  };
}

function DocumentSummary({
  document,
  badges,
  applicant = true,
}: {
  document: ApprovalDocumentSummary;
  badges?: ReactNode;
  applicant?: boolean;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const items: [string, ReactNode][] = [];
  if (applicant && document.initiator)
    items.push([
      t('center.list.applicant'),
      <People key='applicant' people={[document.initiator]} />,
    ]);
  // A task's card already says when it arrived; a document of one's own says when it was submitted.
  if (!applicant && document.startedAt)
    items.push([
      t('center.list.submitted'),
      <Time key='submitted' value={document.startedAt} />,
    ]);
  if (document.status === 'running' && document.currentNodeName)
    items.push([t('center.info.current'), document.currentNodeName]);
  if (document.refKey) items.push([t('center.list.number'), document.refKey]);
  for (const [name, value] of Object.entries(document.summary).slice(0, 3))
    items.push([document.summaryTitles[name] ?? name, formatValue(t, value)]);
  return (
    <>
      {badges ? <div className='flex flex-wrap gap-1.5'>{badges}</div> : null}
      {items.length ? <TaskSummaryFields items={items} /> : null}
    </>
  );
}

function taskCard(
  t: Translate,
  box: Exclude<CenterBox, 'mine'>,
  item: ApprovalTaskListItem,
  summaries: ApprovalClientSlots['taskSummaries'],
): ListCard {
  const { task, document } = item;
  const unread = box === 'cc' && task.status === 'unread';
  // Every extension's badges show; any extension may close the card or name the operation it opens with.
  const extras = summaries.flatMap((summarize) => summarize(item, box) ?? []);
  const closed = box === 'done' || extras.some((extra) => extra.closed);
  const badges = [
    unread && !item.copy ? <StatusBadge key='unread' status='unread' /> : null,
    ...extras.flatMap((extra) => extra.badges),
  ].filter(Boolean);
  const open = extras.find((extra) => extra.open)?.open;
  return {
    documentId: document.id,
    ui: item.ui,
    card: {
      id: task.id,
      title: document.title,
      // What was handled is closed; everything else in these lists still asks for the reader, and copies keep their
      // arrival time after they are read.
      status: closed ? 'completed' : 'pending',
      ...documentStatus(t, document),
      time: closed ? (task.actedAt ?? task.createdAt) : task.createdAt,
      subject: document.approvalKey,
      subjectLabel: document.name,
      icon: approvalIcon(document.icon),
      summary: (
        <>
          {box === 'cc' && item.copy ? (
            <CopyStatus
              key={item.copy.taskId + item.copy.status}
              copy={item.copy}
              documentId={document.id}
            />
          ) : null}
          <DocumentSummary
            document={document}
            badges={badges.length ? badges : undefined}
          />
        </>
      ),
    },
    ...(open ? { open } : {}),
  };
}

function BoxList({
  box,
  q,
  approvalKey,
  status,
  from,
  onShowAll,
}: {
  box: Exclude<CenterBox, 'mine'>;
  q: string;
  approvalKey: string;
  status: TaskCenterStatusTab;
  from: string;
  onShowAll: () => void;
}): ReactElement {
  const { t, i18n } = useApprovalFlowsTranslation();
  const api = useApprovalApi();
  const { taskSummaries } = useApprovalSlots();
  const read =
    box === 'cc' && status !== 'all' ? status === 'closed' : undefined;
  const query = useInfiniteQuery({
    queryKey: [...TASKS_QUERY_KEY, i18n.language, box, q, approvalKey, read],
    refetchOnWindowFocus: box === 'cc',
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      api.tasks({
        locale: i18n.language,
        box,
        pageSize: PAGE_SIZE,
        ...(pageParam ? { pageToken: pageParam } : {}),
        ...(q ? { q } : {}),
        ...(approvalKey ? { approvalKey } : {}),
        ...(read !== undefined ? { read } : {}),
      }),
    getNextPageParam: (page) => page.meta.nextPageToken,
  });
  const cards = (query.data?.pages ?? []).flatMap((page) =>
    page.data.map((item) => taskCard(t, box, item, taskSummaries)),
  );
  const links = useCardLinks(cards, { from, box });
  const more = useLoadMore(() => {
    if (query.hasNextPage && !query.isFetchingNextPage)
      void query.fetchNextPage();
  }, Boolean(query.hasNextPage));
  if (query.isPending) return <TaskListSkeleton />;
  if (query.isError)
    return <ListError error={query.error} retry={() => void query.refetch()} />;
  if (!cards.length)
    return (
      <ListEmpty
        box={box}
        status={status}
        filtered={Boolean(q || approvalKey)}
        onShowAll={onShowAll}
      />
    );
  return (
    <div className='flex flex-col gap-3' {...links.handlers}>
      <TaskList
        tasks={cards.map((item) => item.card)}
        onOpen={links.open}
        showSubject={!approvalKey}
        // Handled tasks list in the order they arrived, not the order they closed, so days would not line up.
        groupByDay={box !== 'done'}
      />
      <div
        ref={more}
        className='flex justify-center py-2 text-sm text-muted-foreground'
      >
        {query.isFetchingNextPage ? (
          <Spinner />
        ) : query.hasNextPage ? (
          <Button
            variant='ghost'
            size='sm'
            onClick={() => void query.fetchNextPage()}
          >
            {t('center.list.loadMore')}
          </Button>
        ) : (
          t('center.list.end')
        )}
      </div>
    </div>
  );
}

function documentCard(
  t: Translate,
  document: ApprovalDocumentSummary,
): ListCard {
  const open = ['draft', 'running', 'returned'].includes(document.status);
  return {
    documentId: document.id,
    card: {
      id: document.id,
      title: document.title,
      status: open ? 'pending' : 'completed',
      ...documentStatus(t, document),
      // The submission time is in the summary; a draft has none.
      time: '',
      subject: document.approvalKey,
      subjectLabel: document.name,
      icon: approvalIcon(document.icon),
      summary: <DocumentSummary document={document} applicant={false} />,
    },
  };
}

function MineList({
  q,
  approvalKey,
  status,
  from,
  onShowAll,
}: {
  q: string;
  approvalKey: string;
  status: TaskCenterStatusTab;
  from: string;
  onShowAll: () => void;
}): ReactElement {
  const { t, i18n } = useApprovalFlowsTranslation();
  const api = useApprovalApi();
  const [page, setPage] = useState(1);
  const statuses = status === 'all' ? undefined : MINE_STATUSES[status];
  const query = useQuery({
    gcTime: 0,
    queryKey: [
      ...MINE_QUERY_KEY,
      i18n.language,
      q,
      approvalKey,
      statuses,
      page,
    ],
    queryFn: () =>
      api.documents({
        locale: i18n.language,
        mine: true,
        page,
        pageSize: PAGE_SIZE,
        ...(q ? { q } : {}),
        ...(approvalKey ? { approvalKey } : {}),
        ...(statuses ? { status: statuses } : {}),
      }),
  });
  const cards = (query.data?.data ?? []).map((document) =>
    documentCard(t, document),
  );
  const links = useCardLinks(cards, { from, box: 'mine' });
  if (query.isPending) return <TaskListSkeleton />;
  if (query.isError)
    return <ListError error={query.error} retry={() => void query.refetch()} />;
  const { meta } = query.data;
  if (!cards.length && page === 1)
    return (
      <ListEmpty
        box='mine'
        status={status}
        filtered={Boolean(q || approvalKey)}
        onShowAll={onShowAll}
      />
    );
  return (
    <div
      className={cn('flex flex-col gap-4', query.isFetching && 'opacity-70')}
      {...links.handlers}
    >
      <TaskList
        tasks={cards.map((item) => item.card)}
        onOpen={links.open}
        showSubject={!approvalKey}
        groupByDay={false}
      />
      <TaskPagination
        page={page}
        pageCount={Math.max(1, Math.ceil(meta.total / meta.pageSize))}
        total={meta.total}
        onPageChange={setPage}
      />
    </div>
  );
}
