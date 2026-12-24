/**
 * One box of tasks (waiting, handled, copied, or an extension's box such as delegated tasks) with its toolbar: the
 * read tabs of copies, the approval filter and the search by title or number, over a list loaded by cursor as it
 * scrolls. It renders no page title or breadcrumb, so the approval center's lists and an extension's page embed it
 * alike. It changes only its own query parameters (`approval`, and `status` on copies) and keeps the host page's.
 * "Clear filters" clears the approval and the search at once; coming back from a document restores the search, the
 * loaded pages and the scroll position.
 */
import { useInfiniteQuery } from '@tanstack/react-query';
import { useTranslation } from '@nocobase/i18n/client';
import {
  Children,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { useLocation, useSearchParams } from 'react-router';

import { CopyStatus } from './copy-status.js';
import type { ApprovalClientSlots } from '../../extensions/slots.js';
import { StatusBadge } from '#components/status-badge';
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
import { FunnelX, Search } from 'lucide-react';
import {
  TaskList,
  TaskListEmpty,
  TaskListSkeleton,
  TaskStatusTabs,
  type TaskCenterStatusTab,
} from '#extensions/nocobase-task-center-ui/index';
import { useApprovalApi } from '#hooks/use-approval-api';
import { useTaskCounts } from '#hooks/use-task-counts';
import { approvalIcon } from '#lib/approval-icons';
import { errorMessage } from '#lib/errors';
import { useApprovalFlowsTranslation, type Translate } from '#lib/i18n';
import type {
  ApprovalTaskGroups,
  ApprovalTaskListItem,
} from '../../../shared/views.js';
import { CENTER_BOXES, type CenterBox } from '../../paths.js';
import { documentCard } from './document-card.js';
import { DocumentSummary } from './document-summary.js';
import { ApprovalFlowFilter, type ApprovalFlowOption } from './flow-filter.js';
import {
  TASKS_QUERY_KEY,
  useCopyFocus,
  type DocumentLinkState,
} from './shared.js';
import {
  PAGE_SIZE,
  documentStatus,
  saveListReturn,
  useCardLinks,
  useListReturn,
  useListReturnKey,
  useRefreshOnCounts,
  useListSearch,
  useRestoreScroll,
  useTaskGroups,
  type ListCard,
  type ListSearchState,
} from './task-list-data.js';

export interface ApprovalTaskBoxViewProps {
  readonly box: Exclude<CenterBox, 'mine'>;
  /** Where a document opened from a card returns to (`location.state.from`); the current URL by default. */
  readonly from?: string;
  /** The menu entry a document opened from a card keeps selected (the document page's `useNavigationSelection`). */
  readonly selectionRouteId?: string;
  /** The box's name in the breadcrumb of a document opened from a card; the center names its own boxes. */
  readonly breadcrumbLabel?: string;
  /** Shows the approval filter; by default where the approvals under each box (`tasks/groups`) list this box. */
  readonly showFlowFilter?: boolean;
  /** Replaces the empty list's wording, such as an extension's box in its own namespace. */
  readonly emptyTitle?: string;
  readonly emptyDescription?: string;
}

/** A box's task list with its filters; see the file's description. */
export function ApprovalTaskBoxView({
  box,
  from,
  selectionRouteId,
  breadcrumbLabel,
  showFlowFilter,
  emptyTitle,
  emptyDescription,
}: ApprovalTaskBoxViewProps): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const location = useLocation();
  const [search, setSearch] = useSearchParams();
  const counts = useTaskCounts();
  const groups = useTaskGroups();
  useRefreshOnCounts(counts);
  useCopyFocus(box === 'cc');
  const returnTo = from ?? `${location.pathname}${location.search}`;
  const left = useListReturn(useListReturnKey(returnTo));
  // Only the list first shown goes back to where it was left.
  const [restoreTop, setRestoreTop] = useState(left?.top);
  // The list's search, sent to the server; typed searches never reach the URL or the history.
  const listSearch = useListSearch(left?.q);
  const { q } = listSearch;
  const boxGroups = (groups as Readonly<Record<string, unknown>> | undefined)?.[
    box
  ] as ApprovalTaskGroups['pending'] | undefined;
  const filterShown =
    showFlowFilter ??
    ((CENTER_BOXES as readonly string[]).includes(box) ||
      boxGroups !== undefined);
  // Without the filter the box neither reads nor writes `approval`, which the host page may use itself.
  const approvalKey = filterShown ? (search.get('approval') ?? '') : '';
  const tabbed = box === 'cc';
  const status = tabbed ? statusTabOf(search.get('status')) : 'all';

  // Changes only the named parameters, on the URL as it is now, so the host page's parameters stay.
  const update = (
    next: Readonly<Record<string, string>>,
    replace: boolean,
  ): void => {
    setSearch(
      (current) => {
        const params = new URLSearchParams(current);
        for (const [name, value] of Object.entries(next))
          if (value) params.set(name, value);
          else params.delete(name);
        return params;
      },
      { replace },
    );
  };

  // The approval and the search together, in one step; the status tab of copies stays.
  const clearFilters = (): void => {
    listSearch.clear();
    if (approvalKey) update({ approval: '' }, false);
  };

  const options: ApprovalFlowOption[] = (boxGroups ?? []).map((group) => ({
    key: group.approvalKey,
    label: group.name,
    count: group.count,
  }));
  const unreadCount = approvalKey
    ? groups?.cc.find((group) => group.approvalKey === approvalKey)?.count
    : counts?.ccUnread;
  const link: DocumentLinkState = {
    from: returnTo,
    box,
    ...(selectionRouteId ? { routeId: selectionRouteId } : {}),
    ...(breadcrumbLabel ? { boxLabel: breadcrumbLabel } : {}),
  };

  return (
    <div className='flex flex-col gap-4'>
      {tabbed ? (
        <TaskStatusTabs
          value={status}
          onValueChange={(value) =>
            update({ status: value === 'all' ? '' : value }, true)
          }
          labels={{
            pending: t('center.statusTabs.unread'),
            closed: t('center.statusTabs.read'),
          }}
          {...(unreadCount ? { counts: { pending: unreadCount } } : {})}
        />
      ) : null}
      <ListToolbar
        search={listSearch}
        onClear={q && approvalKey ? clearFilters : undefined}
      >
        {filterShown ? (
          <ApprovalFlowFilter
            options={options}
            loading={groups === undefined}
            value={approvalKey}
            attention={box !== 'cc'}
            // Another approval is a new entry in the history and clears the status tab where the box owns one; in
            // other boxes `status` belongs to the host page and stays.
            onValueChange={(value) =>
              update(
                tabbed ? { approval: value, status: '' } : { approval: value },
                false,
              )
            }
          />
        ) : null}
      </ListToolbar>
      <BoxList
        key={`${box}|${q}|${approvalKey}|${status}`}
        box={box}
        q={q}
        approvalKey={approvalKey}
        status={status}
        link={link}
        restoreTop={restoreTop}
        onRestored={() => setRestoreTop(undefined)}
        onShowAll={() => update({ status: '' }, true)}
        onClearFilters={clearFilters}
        emptyTitle={emptyTitle}
        emptyDescription={emptyDescription}
      />
    </div>
  );
}

const statusTabOf = (value: string | null): TaskCenterStatusTab =>
  value === 'pending' || value === 'closed' ? value : 'all';

/**
 * The toolbar's single row: the filter given as children, then the search by title or number, and "Clear filters"
 * where `onClear` is given (both an approval and a search apply).
 */
export function ListToolbar({
  search,
  onClear,
  children,
}: {
  search: ListSearchState;
  onClear?: (() => void) | undefined;
  children?: ReactNode;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  return (
    <div className='flex items-center gap-2'>
      {children}
      <ListSearch
        key={search.resetKey}
        initial={search.q}
        onChange={search.setQ}
      />
      {onClear ? (
        // A phone keeps the icon, named for screen readers, so the search stays wide enough to read.
        <Button
          variant='ghost'
          className='shrink-0 px-2.5 sm:px-3'
          aria-label={t('center.filters.clear')}
          onClick={onClear}
        >
          <FunnelX aria-hidden />
          <span className='hidden sm:inline'>{t('center.filters.clear')}</span>
        </Button>
      ) : null}
    </div>
  );
}

/** The list's own search, by title or number: sent once typing settles for 300 ms. */
export function ListSearch({
  initial = '',
  onChange,
}: {
  initial?: string;
  onChange: (value: string) => void;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const [text, setText] = useState(initial);
  const changeRef = useRef(onChange);
  useLayoutEffect(() => {
    changeRef.current = onChange;
  });
  useEffect(() => {
    const timer = setTimeout(() => changeRef.current(text.trim()), 300);
    return () => clearTimeout(timer);
  }, [text]);
  return (
    <div className='relative min-w-0 flex-1'>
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

export function ListError({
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

export function ListEmpty({
  box,
  status,
  filtered,
  onShowAll,
  onClearFilters,
  title,
  description,
}: {
  box: string;
  status: TaskCenterStatusTab;
  filtered: boolean;
  onShowAll: () => void;
  /** Clears the approval and the search at once; offered when a filter left the list empty. */
  onClearFilters: () => void;
  /** Replaces the unfiltered list's wording, such as an extension's box in its own namespace. */
  title?: string | undefined;
  description?: string | undefined;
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
        filtered
          ? t('center.list.noMatches')
          : (title ?? text(`center.empty.${box}`))
      }
      description={
        filtered
          ? t('center.emptyHint.filtered')
          : (description ?? text(`center.emptyHint.${box}`))
      }
      {...(status === 'all' ? {} : { onShowAll })}
      action={
        filtered ? (
          <Button variant='outline' size='sm' onClick={onClearFilters}>
            {t('center.filters.clear')}
          </Button>
        ) : undefined
      }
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
  link,
  restoreTop,
  onRestored,
  onShowAll,
  onClearFilters,
  emptyTitle,
  emptyDescription,
}: {
  box: Exclude<CenterBox, 'mine'>;
  q: string;
  approvalKey: string;
  status: TaskCenterStatusTab;
  link: DocumentLinkState;
  restoreTop: number | undefined;
  onRestored: () => void;
  onShowAll: () => void;
  onClearFilters: () => void;
  emptyTitle: string | undefined;
  emptyDescription: string | undefined;
}): ReactElement {
  const { t, i18n } = useApprovalFlowsTranslation();
  const api = useApprovalApi();
  const { taskSummaries, documentBadges } = useApprovalSlots();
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
  // The viewer's own documents waiting for their changes: listed above their tasks, but not tasks themselves.
  const revisions = useInfiniteQuery({
    queryKey: [...TASKS_QUERY_KEY, i18n.language, 'toRevise', q, approvalKey],
    enabled: box === 'pending',
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      api.documents({
        locale: i18n.language,
        mine: true,
        status: 'returned',
        includePluginDrafts: true,
        page: pageParam,
        pageSize: PAGE_SIZE,
        ...(q ? { q } : {}),
        ...(approvalKey ? { approvalKey } : {}),
      }),
    getNextPageParam: ({ meta }) =>
      meta.page * meta.pageSize < meta.total ? meta.page + 1 : undefined,
  });
  const own = (revisions.data?.pages ?? [])
    .flatMap((page) => page.data)
    .map((document) => {
      const badges = Children.toArray(
        documentBadges.map((badge) => badge(document)),
      );
      const item = documentCard(
        t,
        document,
        document.endedAt ?? undefined,
        badges.length ? badges : undefined,
      );
      return document.status === 'draft'
        ? {
            ...item,
            toSubmit: true,
            card: {
              ...item.card,
              statusLabel: t('center.list.toSubmit'),
              statusVariant: 'secondary' as const,
            },
          }
        : { ...item, toSubmit: false };
    });
  // What someone was asked to submit stands apart from what came back to be changed.
  const ownGroups = [
    { key: 'toSubmit', items: own.filter((item) => item.toSubmit) },
    { key: 'toRevise', items: own.filter((item) => !item.toSubmit) },
  ].filter((group) => group.items.length);
  const revisionCards = ownGroups.flatMap((group) => group.items);
  const cards = (query.data?.pages ?? []).flatMap((page) =>
    page.data.map((item) => taskCard(t, box, item, taskSummaries)),
  );
  const listRef = useRef<HTMLDivElement | null>(null);
  // The loaded pages stay in the query's cache, so the list comes back as long as it was and scrolls to where it was.
  const returnKey = useListReturnKey(link.from);
  const links = useCardLinks([...revisionCards, ...cards], link, () =>
    saveListReturn(returnKey, listRef.current, { q }),
  );
  // The revisions stand above the tasks, so the position is right only once both have loaded.
  const loaded = query.isSuccess && (box !== 'pending' || revisions.isSuccess);
  useRestoreScroll(listRef, restoreTop, loaded, onRestored);
  const more = useLoadMore(() => {
    if (query.hasNextPage && !query.isFetchingNextPage)
      void query.fetchNextPage();
  }, Boolean(query.hasNextPage));
  if (query.isPending || (box === 'pending' && revisions.isPending))
    return <TaskListSkeleton />;
  if (query.isError)
    return <ListError error={query.error} retry={() => void query.refetch()} />;
  if (revisions.isError)
    return (
      <ListError
        error={revisions.error}
        retry={() => void revisions.refetch()}
      />
    );
  if (!cards.length && !revisionCards.length)
    return (
      <ListEmpty
        box={box}
        status={status}
        filtered={Boolean(q || approvalKey)}
        onShowAll={onShowAll}
        onClearFilters={onClearFilters}
        title={emptyTitle}
        description={emptyDescription}
      />
    );
  return (
    <div ref={listRef} className='flex flex-col gap-3' {...links.handlers}>
      {ownGroups.map(({ key, items }, index) => (
        <section
          key={key}
          aria-label={t(`center.list.${key}`)}
          className='mb-3 flex flex-col gap-3'
          data-slot={
            key === 'toSubmit' ? 'approval-to-submit' : 'approval-to-revise'
          }
        >
          <h3 className='text-xs font-medium text-muted-foreground'>
            {t(`center.list.${key}`)}
          </h3>
          <TaskList
            tasks={items.map((item) => item.card)}
            onOpen={links.open}
            showSubject={!approvalKey}
            groupByDay={false}
          />
          {revisions.hasNextPage && index === ownGroups.length - 1 ? (
            <Button
              variant='ghost'
              size='sm'
              className='self-center'
              disabled={revisions.isFetchingNextPage}
              onClick={() => void revisions.fetchNextPage()}
            >
              {revisions.isFetchingNextPage ? <Spinner /> : null}
              {t('center.list.loadMore')}
            </Button>
          ) : null}
        </section>
      ))}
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
