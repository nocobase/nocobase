// Generated from packages/plugins/app-plugin-notification-in-app/client/inbox-page/use-inbox-page.tsx: edit it there, then run `node scripts/sync-ui-library-inbox.mjs`.
import { ApiClientError, useToaster } from '@nocobase/app-client';
import {
  inboxKeys,
  useInboxActions,
  useInboxItems,
  useInboxRefresh,
  useInboxUnreadCount,
  type InboxItem,
} from '@nocobase/app-plugin-notification-in-app/client/inbox';
import { useTranslation } from '@nocobase/i18n/client';
import {
  useIsMutating,
  useMutation,
  useQueryClient,
  type MutationFilters,
} from '@tanstack/react-query';
import {
  type ComponentProps,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';

import { useInboxCategories } from './categories.js';
import type { InboxAction } from './inbox-actions.js';
import { InboxRail } from './inbox-rail.js';
import { InboxList, type InboxListCollection } from './inbox-list.js';
import {
  activeCollection,
  categoriesOf,
  collectionCategories,
  entriesOf,
  entryCategories,
  entryLink,
  entryUrl,
  freshIds,
  groupEntries,
  inboxFilterParams,
  isSettled,
  mergeWaiting,
  readInboxFilter,
  shownEntries,
  stepSelection,
  unreadByCategory,
  waitingByCategory,
  withOpened,
  type InboxCollectionState,
  type InboxEntry,
  type InboxOpened,
} from './model.js';
import { ContributorScope } from './registry-scope.js';
import {
  categoriesOfRegistry,
  useFeedItems,
  useInboxRegistry,
} from './registry.js';
import {
  inboxSourceKeys,
  useCompletePending,
  useInboxNotices,
  useInboxPending,
  useInboxWaiting,
  type InboxSource,
} from './source.js';

import type {
  InboxNotify,
  InboxPageProps,
  InboxWorkspaceDetailProps,
  InboxWorkspaceHeaderProps,
} from './inbox-page.js';

/** Marks a detail opened over the list in the history, so the entry below it is that list. */
const OPENED_FROM_LIST = { inboxOpenedFromList: true };

/** Whether the list and the detail stand side by side (`lg`), so showing an item leaves no list behind. */
function showsBothPanes(): boolean {
  return window.matchMedia?.('(min-width: 1024px)').matches ?? true;
}

const NONE_OPENED: InboxOpened = new Map();

function isEditableTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  );
}

/** Whether a mark of the item is on its way, from this page or the header's popover. */
function readPending(id: string | null): MutationFilters {
  return {
    mutationKey: inboxKeys.mark,
    predicate: ({ state }) => {
      const variables = state.variables as
        { readonly id?: string; readonly action?: InboxAction } | undefined;
      return variables?.id === id && variables?.action === 'read';
    },
  };
}

function useDefaultNotify(): InboxNotify {
  const toaster = useToaster();
  const { t } = useTranslation();
  return useMemo(
    () => ({
      success: (title: string) => void toaster.show({ type: 'success', title }),
      error: (error: unknown) =>
        void toaster.show({
          type: 'error',
          title:
            error instanceof ApiClientError && error.status === 403
              ? t('inbox.forbidden', {
                  defaultValue: 'You are not allowed to do this.',
                })
              : t('inbox.requestFailed', {
                  defaultValue: 'The request failed. Try again.',
                }),
        }),
    }),
    [toaster, t],
  );
}

type InboxPageState = {
  showsDetail: boolean;
  header: InboxWorkspaceHeaderProps;
  /** @deprecated The list's tabs and type filter carry the views and categories; kept for pages that render `InboxRail`. */
  rail: ComponentProps<typeof InboxRail>;
  list: ComponentProps<typeof InboxList>;
  detail: InboxWorkspaceDetailProps;
};

export type InboxPageContentProps = Omit<
  InboxPageProps,
  'registry' | 'source'
> & {
  readonly source: InboxSource;
};

/** Load the inbox and prepare filter, selection and action bindings for each section. */
export function useInboxPage({
  source,
  title,
  description,
  detailToolbar,
  listFooter,
  onPendingChange,
  notify: givenNotify,
  pageSize,
  idPrefix = 'nocobase-inbox',
}: InboxPageContentProps): InboxPageState {
  const { t } = useTranslation();
  const defaultNotify = useDefaultNotify();
  const notify = givenNotify ?? defaultNotify;
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const registry = useInboxRegistry();
  const categories = categoriesOfRegistry(registry);
  const collections = collectionCategories(categories);
  const [params, setParams] = useSearchParams();
  const filter = readInboxFilter(params, categories);
  const { view, kind } = filter;
  const collection = activeCollection(filter, params, categories);
  const collectionId = collection ? params.get(collection.param) : null;
  const selectedParam = collection ? null : params.get('item');
  // A feed's item (a contributor's decision kept in its own API, by its own parameter), shown instead of an inbox item.
  const feeds = useFeedItems(registry);
  const shownFeed = collection
    ? undefined
    : feeds.find(({ feed }) => params.get(feed.param));
  const feedSelection = shownFeed
    ? { feed: shownFeed.feed, id: params.get(shownFeed.feed.param) ?? '' }
    : null;
  const showsDetail = Boolean(selectedParam || collectionId || feedSelection);
  const feedCount = feeds.reduce((sum, { items }) => sum + items.length, 0);
  useInboxRefresh(source.refreshTopics);

  const pages = useInboxItems(pageSize, {
    ...(filter.category ? { category: filter.category } : {}),
    unreadOnly: view === 'unread',
  });
  const inboxCategories = useInboxCategories();
  // What was opened since Unread was last chosen or filtered stays listed there once read, where it was. Another view
  // or filter starts a new round.
  const roundKey = `${view}:${kind}:${filter.category ?? ''}`;
  const [round, setRound] = useState({ key: roundKey, opened: NONE_OPENED });
  if (round.key !== roundKey) setRound({ key: roundKey, opened: NONE_OPENED });
  const opened =
    view === 'unread' && round.key === roundKey ? round.opened : NONE_OPENED;
  const items = useMemo(
    () =>
      withOpened(pages.data?.pages.flatMap((page) => page.data) ?? [], opened),
    [pages.data, opened],
  );
  const ids = useMemo(
    () => [...new Set(items.map((item) => item.notificationId))],
    [items],
  );
  const notices = useInboxNotices(source, ids);
  const waiting = useInboxWaiting(source);
  const unreadTotal = useInboxUnreadCount();
  const pending = useInboxPending(source);
  const actions = useInboxActions();

  const entries = useMemo(
    () =>
      mergeWaiting(waiting.data ?? [], entriesOf(items, notices.data ?? [])),
    [waiting.data, items, notices.data],
  );
  const groups = groupEntries(entries, categories);
  const unread =
    unreadTotal.data ??
    Object.values(unreadByCategory(groups)).reduce(
      (sum, count) => sum + count,
      0,
    );
  const waitingCounts = waitingByCategory(groups, categories, pending.data);
  const pendingTotal =
    Object.values(waitingCounts).reduce((sum, count) => sum + count, 0) +
    feedCount;
  const visible = shownEntries(filter, groups, categories, opened);
  // Pending needs no more pages once it lists as many items as wait, so an empty one does not read the whole inbox. That
  // takes a complete count: while a source gives none, its items may still be on a later page.
  const pendingCategories = entryCategories(categoriesOf('todo', categories));
  const pendingCounts = useCompletePending(
    source,
    pendingCategories,
    view === 'todo',
  );
  const pendingListed =
    view === 'todo' &&
    pendingCategories.every(
      ({ id }, index) =>
        (groups[id] ?? []).filter((entry) => !isSettled(entry)).length >=
        (pendingCounts[index] ?? Infinity),
    );

  const openedFromList =
    (location.state as Partial<typeof OPENED_FROM_LIST> | null)
      ?.inboxOpenedFromList === true;

  function replaceParams(next: URLSearchParams): void {
    setParams(next, { replace: true });
  }

  /**
   * Shows an item, a feed's or a collection's record. On a narrow screen the detail takes the list's place, so it gets
   * an entry of its own and Back returns to the list; another record chosen from there replaces it.
   */
  function showDetail(next: URLSearchParams): void {
    if (showsDetail)
      setParams(next, { replace: true, state: location.state as unknown });
    else if (showsBothPanes()) replaceParams(next);
    else setParams(next, { state: OPENED_FROM_LIST });
  }

  function setParam(name: string, value: string | null): void {
    const next = new URLSearchParams(params);
    if (value) {
      next.set(name, value);
      showDetail(next);
      return;
    }
    if (showsDetail && openedFromList) {
      // The list this detail opened over is the entry below: going back to it leaves no second one behind.
      void navigate(-1);
      return;
    }
    next.delete(name);
    replaceParams(next);
  }

  /** The params with every selection removed: the item, a feed's and a collection's. */
  function withoutSelection(): URLSearchParams {
    const next = new URLSearchParams(params);
    next.delete('item');
    for (const { feed } of feeds) next.delete(feed.param);
    for (const category of collections) next.delete(category.param);
    return next;
  }

  // Each collection's hook runs on every render, in the registry's order, which is fixed for the page.
  const collectionStates: Record<string, InboxCollectionState> = {};
  for (const category of collections)
    collectionStates[category.id] = category.useCollection({
      filter,
      entries,
      selectedId: params.get(category.param),
      onSelect: (id) => {
        const next = withoutSelection();
        next.set(category.param, id);
        showDetail(next);
      },
      params,
      onParams: replaceParams,
    });
  const listCollections: Record<string, InboxListCollection> = {};
  for (const [id, state] of Object.entries(collectionStates))
    listCollections[id] = {
      group: state.group,
      count: state.count,
      list: state.list,
    };

  const failedDetails = [notices, waiting, pending].filter(
    (query) => query.isError,
  );
  const loaded =
    pages.data !== undefined &&
    (waiting.data !== undefined || waiting.isError) &&
    (ids.length === 0 || notices.data !== undefined || notices.isError) &&
    (kind !== 'all' ||
      Object.values(collectionStates).every((state) => state.loaded));
  // The item shown stays shown once it leaves the list, such as when its decision is made in Pending.
  const [kept, setKept] = useState<InboxEntry | null>(null);
  const selected =
    visible.find((entry) => entry.item.id === selectedParam) ??
    (selectedParam && kept?.item.id === selectedParam ? kept : null) ??
    visible[0] ??
    null;
  if (
    (selected?.item.id ?? null) !== (kept?.item.id ?? null) ||
    selected?.item.readAt !== kept?.item.readAt
  )
    setKept(selected);

  // An address may name an item Unread no longer lists, such as after reloading the detail of a read one. Showing the
  // list instead leaves no other item, or an empty detail without a way back, in its place on a narrow screen.
  const gone =
    view === 'unread' &&
    selectedParam !== null &&
    selected?.item.id !== selectedParam &&
    loaded &&
    !pages.isFetching;
  const leftRef = useRef<string | null>(null);
  useEffect(() => {
    // Once per history entry: going back takes effect later, and a second step would leave the inbox.
    if (!gone || leftRef.current === location.key) return;
    leftRef.current = location.key;
    setParam('item', null);
  });

  const onPendingChangeRef = useRef(onPendingChange);
  useEffect(() => {
    onPendingChangeRef.current = onPendingChange;
  });
  useEffect(() => {
    if (loaded) onPendingChangeRef.current?.(pendingTotal);
  }, [loaded, pendingTotal]);

  // Items present when the list first loaded do not animate; later arrivals (realtime pushes) slide in. The first
  // loaded list is remembered while rendering (derived state, no effect).
  const [initialIds, setInitialIds] = useState<ReadonlySet<string> | null>(
    null,
  );
  if (initialIds === null && loaded)
    setInitialIds(new Set(entries.map((entry) => entry.item.id)));
  const fresh = useMemo(
    () => freshIds(entries, initialIds),
    [entries, initialIds],
  );

  // The items marked on this page or shown read by address: each once, so one marked unread while shown stays so.
  const handledRef = useRef(new Set<string>());
  const waitingKey = inboxSourceKeys(source).waiting();
  /** Keeps an item listed in this round of Unread as `item` reads, or no longer when null. */
  function keepOpened(id: string, item: InboxItem | null): void {
    if (view !== 'unread') return;
    setRound((current) => {
      if (current.key !== roundKey) return current;
      const next = new Map(current.opened);
      if (item) next.set(id, item);
      else next.delete(id);
      return { ...current, opened: next };
    });
  }
  function act(entry: InboxEntry, action: InboxAction): void {
    const { id } = entry.item;
    const readAt = action === 'read' ? new Date().toISOString() : undefined;
    handledRef.current.add(id);
    keepOpened(id, action === 'delete' ? null : { ...entry.item, readAt });
    // The plugin's hook updates the cached pages and count; what the source listed as waiting is updated here.
    queryClient.setQueryData<readonly InboxEntry[]>(waitingKey, (data) =>
      action === 'delete'
        ? data?.filter((candidate) => candidate.item.id !== id)
        : data?.map((candidate) =>
            candidate.item.id === id
              ? { ...candidate, item: { ...candidate.item, readAt } }
              : candidate,
          ),
    );
    actions.mark(id, action).then(
      () => {
        if (action === 'delete')
          notify.success(t('inbox.deleted', { defaultValue: 'Deleted.' }));
      },
      (error: unknown) => {
        keepOpened(
          id,
          action === 'delete' ? (opened.get(id) ?? null) : entry.item,
        );
        notify.error(error);
      },
    );
  }
  // "Mark all read" acts on what is shown: everything in All with every kind, otherwise the loaded unread items listed.
  const everything = view !== 'todo' && kind === 'all' && !filter.category;
  const unreadShown = everything
    ? (unreadTotal.data ?? 0)
    : visible.filter((entry) => !entry.item.readAt).length;
  const readAll = useMutation({
    mutationFn: async (): Promise<void> => {
      if (everything) {
        await actions.readAll();
        return;
      }
      const targets = visible.filter((entry) => !entry.item.readAt);
      await Promise.all(
        targets.map((entry) => actions.mark(entry.item.id, 'read')),
      );
    },
    // It empties Unread, the opened items included.
    onMutate: () => {
      setRound({ key: roundKey, opened: NONE_OPENED });
      return round;
    },
    onSuccess: () =>
      notify.success(
        t('inbox.allRead', { defaultValue: 'All marked as read.' }),
      ),
    onError: (error, _variables, before) => {
      if (before) setRound(before);
      notify.error(error);
    },
  });

  // An item the address names (a click in the header's popover, a link in a notification) is read by being shown; the
  // default selection is not.
  const reading = useIsMutating(readPending(selectedParam)) > 0;
  useEffect(() => {
    const handled = handledRef.current;
    if (!selectedParam) handled.clear();
    if (!selected || selected.item.id !== selectedParam) return;
    if (handled.has(selectedParam)) return;
    // The popover's own mark may still be on its way, already shown as read but undone if it fails; `reading` runs this
    // again once it settles.
    if (reading || queryClient.isMutating(readPending(selectedParam)) > 0)
      return;
    if (selected.item.readAt) handled.add(selectedParam);
    // oxlint-disable-next-line react-hooks/set-state-in-effect -- Being shown by address is what opens it.
    else act(selected, 'read');
  });

  function select(entry: InboxEntry): void {
    const next = withoutSelection();
    next.set('item', entry.item.id);
    showDetail(next);
    if (!entry.item.readAt) act(entry, 'read');
  }

  function open(entry: InboxEntry): void {
    if (!entry.item.readAt) act(entry, 'read');
    const link = entryLink(entry);
    if (link) void navigate(link);
    else {
      const url = entryUrl(entry);
      if (url) window.open(url, '_blank', 'noopener,noreferrer');
    }
  }

  function run(entry: InboxEntry, action: InboxAction): void {
    if (action === 'delete') {
      const next = stepSelection(
        visible.map((candidate) => candidate.item.id),
        entry.item.id,
        1,
      );
      setParam('item', next && next !== entry.item.id ? next : null);
    }
    act(entry, action);
  }

  // j / k / Enter, ignored while typing, with a modifier, or when a dialog is open.
  const keysRef = useRef<{
    visible: typeof visible;
    selected: typeof selected;
    select: typeof select;
    open: typeof open;
  } | null>(null);
  useEffect(() => {
    keysRef.current = { visible, selected, select, open };
  });
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditableTarget(event.target)) return;
      if (document.querySelector('[role="dialog"], [role="alertdialog"]'))
        return;
      const current = keysRef.current;
      if (!current) return;
      const key = event.key.toLowerCase();
      if (key === 'j' || key === 'k') {
        const id = stepSelection(
          current.visible.map((entry) => entry.item.id),
          current.selected?.item.id ?? null,
          key === 'j' ? 1 : -1,
        );
        const entry = current.visible.find(
          (candidate) => candidate.item.id === id,
        );
        if (!entry) return;
        event.preventDefault();
        current.select(entry);
        document
          .querySelector(
            `[data-inbox-item="${CSS.escape(entry.item.id)}"] button`,
          )
          ?.scrollIntoView?.({ block: 'nearest' });
      } else if (
        event.key === 'Enter' &&
        current.selected &&
        (event.target === document.body ||
          event.target === document.documentElement)
      ) {
        event.preventDefault();
        current.open(current.selected);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return {
    showsDetail: showsDetail && !gone,
    header: {
      title,
      description,
      refreshing: Boolean(
        (pages.isFetching || notices.isFetching || waiting.isFetching) &&
        pages.data,
      ),
      readAllPending: readAll.isPending,
      unreadShown,
      markRead: () => readAll.mutate(),
      hasFailedDetails: failedDetails.length > 0,
      retrying: failedDetails.some((query) => query.isFetching),
      retry: () => {
        for (const query of failedDetails) void query.refetch();
      },
    },
    rail: {
      filter,
      unread,
      pending: pendingTotal,
      categories: inboxCategories,
      idPrefix,
      onFilter: (value) =>
        replaceParams(inboxFilterParams(withoutSelection(), value, categories)),
    },
    list: {
      filter,
      unread,
      pending: pendingTotal,
      notificationCategories: inboxCategories,
      waiting: waitingCounts,
      feedCount,
      groups,
      opened,
      fresh,
      idPrefix,
      feeds: feeds.map(({ feed, items: feedItems }) =>
        feedItems.length === 0 ? null : (
          <ContributorScope
            key={feed.id}
            namespace={feed.namespace}
            resources={feed.resources}
          >
            <feed.List
              items={feedItems as never[]}
              selectedId={
                feedSelection?.feed === feed ? feedSelection.id : null
              }
              onSelect={(id) => {
                const next = withoutSelection();
                next.set(feed.param, id);
                showDetail(next);
              }}
            />
          </ContributorScope>
        ),
      ),
      loaded: loaded || items.length > 0,
      query: {
        isError: pages.isError,
        error: pages.error,
        isFetching: pages.isFetching,
        isFetchingNextPage: pages.isFetchingNextPage,
        refetch: pages.refetch,
        fetchNextPage: pages.fetchNextPage,
        hasNextPage: pages.hasNextPage && !pendingListed,
        nextPageToken: pages.data?.pages.at(-1)?.nextPageToken,
      },
      selectedId:
        feedSelection || collectionId ? null : (selected?.item.id ?? null),
      busy: actions.pending,
      // A new view or notification category lists other items, so the selection goes; a type keeps it.
      onFilter: (value) =>
        replaceParams(
          inboxFilterParams(
            value.view !== view ||
              (value.category ?? null) !== (filter.category ?? null)
              ? withoutSelection()
              : params,
            value,
            categories,
          ),
        ),
      collections: listCollections,
      footer: listFooter,
      onSelect: select,
      onOpen: open,
      onAction: run,
    },
    detail: {
      collection,
      collectionId,
      feedSelection,
      setParam,
      selected,
      busy: actions.pending,
      run,
      open,
      detailToolbar,
      idPrefix,
    },
  };
}
