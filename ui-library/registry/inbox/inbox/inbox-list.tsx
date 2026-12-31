// Generated from packages/plugins/app-plugin-notification-in-app/client/inbox-page/inbox-list.tsx: edit it there, then run `node scripts/sync-ui-library-inbox.mjs`.
import { AlertCircleIcon, InboxIcon } from 'lucide-react';
import {
  useEffect,
  useRef,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react';

import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from '#components/ui/alert';
import { Button } from '#components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '#components/ui/empty';
import { Kbd } from '#components/ui/kbd';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '#components/ui/select';
import { Skeleton } from '#components/ui/skeleton';
import { Spinner } from '#components/ui/spinner';
import { Tabs, TabsList, TabsTrigger } from '#components/ui/tabs';
import { cn } from 'cn';
import type { InboxCategoryOption } from './categories.js';

import { useInboxFrameText } from './frame.js';
import type { InboxAction } from './inbox-actions.js';
import { InboxItemCard } from './inbox-item.js';
import {
  categoriesOf,
  kindsOf,
  shownGroups,
  type InboxEntry,
  type InboxFilter,
  type InboxGroups,
  type InboxOpened,
  type InboxView,
} from './model.js';
import { categoriesOfRegistry, useInboxRegistry } from './registry.js';

export interface InboxListQuery {
  readonly isError: boolean;
  readonly error: unknown;
  readonly hasNextPage: boolean;
  /** The next page's token, which tells a page that loaded from one that failed. */
  readonly nextPageToken?: string;
  /** Whether anything is being read, the next page or the pages shown; the next page then waits to load by itself. */
  readonly isFetching?: boolean;
  readonly isFetchingNextPage: boolean;
  refetch(): unknown;
  fetchNextPage(): unknown;
}

/** What a collection category shows in the list: its group while every kind shows, its list while selected. */
export interface InboxListCollection {
  /** Its group, after the category it follows. */
  readonly group?: ReactNode;
  /** How many records its group lists; the group shows only above zero. */
  readonly count?: number;
  /** Its list, in place of the items while the kind filter selects it. */
  readonly list?: ReactNode;
}

export interface InboxListProps {
  readonly filter: InboxFilter;
  /** Every unread item, the count on the Unread tab. */
  readonly unread?: number;
  /** What waits on the viewer, the count on the Pending tab and the header badge's. */
  readonly pending?: number;
  /** The notification categories, offered after the types in the type filter, each with its unread count. */
  readonly notificationCategories?: readonly InboxCategoryOption[];
  /** What waits in each waiting category, beside its group's heading; its unsettled items when left out. */
  readonly waiting?: Readonly<Record<string, number>>;
  readonly groups: InboxGroups;
  /** The items opened in this round of Unread, which stay listed there once read. */
  readonly opened?: InboxOpened;
  readonly loaded: boolean;
  readonly query: InboxListQuery;
  readonly selectedId: string | null;
  /** Items that arrived after the list first loaded. */
  readonly fresh?: ReadonlySet<string>;
  readonly busy: boolean;
  readonly onFilter: (filter: InboxFilter) => void;
  readonly onSelect: (entry: InboxEntry) => void;
  readonly onOpen: (entry: InboxEntry) => void;
  readonly onAction: (entry: InboxEntry, action: InboxAction) => void;
  /** The feeds' sections (decisions kept in a contributor's own API), shown first with every kind or decisions. */
  readonly feeds?: ReactNode;
  readonly feedCount?: number;
  /** What each collection category shows, by its id. */
  readonly collections?: Readonly<Record<string, InboxListCollection>>;
  /** Beside the kind filter, such as a sound reminder switch. */
  readonly footer?: ReactNode;
  /** The prefix of the element ids it renders. */
  readonly idPrefix?: string;
}

/** The type filter's value for a notification category; the types use their own ids. */
const CATEGORY_VALUE = 'category:';

/**
 * The inbox's list column. At its top, the views as tabs — Pending with the count of what waits on the viewer (the
 * header badge's number), Unread with the unread count, and All — and, at the end of the same row, one type filter
 * beside the `footer` slot: every
 * type, the registry's categories, then the notification categories with their unread counts. The filter is left out
 * while it would offer every type alone. Below, the items in groups: the feeds' sections, each entry category's group with each collection's group after the
 * category it follows; scrolling near the end loads the next page, with "load more" as the fallback. To do lists only what still waits; its kind filter offers only the waiting
 * categories and the collections offered there. A collection selected by the kind filter lists its own records in
 * place of the items. The keyboard hint sits at the bottom.
 */
export function InboxList({
  filter,
  unread = 0,
  pending = 0,
  notificationCategories = [],
  waiting,
  groups,
  opened,
  loaded,
  query,
  selectedId,
  fresh,
  busy,
  onFilter,
  onSelect,
  onOpen,
  onAction,
  feeds,
  feedCount = 0,
  collections = {},
  footer,
  idPrefix = 'nocobase-inbox',
}: InboxListProps): ReactElement {
  const { t } = useInboxFrameText();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const categories = categoriesOfRegistry(useInboxRegistry());
  const { view, kind } = filter;
  const shown = shownGroups(filter, groups, categories, opened);
  const selectedCollection = categories.find(
    (category) => category.type === 'collection' && category.id === kind,
  );
  const shownCollections =
    kind === 'all'
      ? categoriesOf(view, categories).filter(
          (category) =>
            category.type === 'collection' &&
            (collections[category.id]?.count ?? 0) > 0,
        )
      : [];
  const firstEntries = shown[0]?.category.id;
  const showFeeds = (kind === 'all' || kind === firstEntries) && feedCount > 0;
  const empty =
    loaded &&
    !showFeeds &&
    shownCollections.length === 0 &&
    shown.every(({ entries }) => entries.length === 0);
  const kinds = kindsOf(view, categories).map((value) => ({
    value,
    label:
      value === 'all'
        ? t('inbox.kinds.all', { defaultValue: 'All types' })
        : (categories.find((category) => category.id === value)?.label(t) ??
          value),
  }));
  // Pending lists only what waits, so the notification categories are offered in Unread and All.
  const listedCategories = view === 'todo' ? [] : notificationCategories;
  // A category the address still selects stays listed after it leaves the directory and has nothing unread, such as
  // an old link opened after its last message was read: by its name when known, else by its key.
  const offeredCategories =
    filter.category &&
    !listedCategories.some((category) => category.key === filter.category)
      ? [
          ...listedCategories,
          {
            key: filter.category,
            label:
              notificationCategories.find(
                (category) => category.key === filter.category,
              )?.label ?? filter.category,
            unread: 0,
          },
        ]
      : listedCategories;
  const typeOptions = [
    ...kinds,
    ...offeredCategories.map((category) => ({
      value: CATEGORY_VALUE + category.key,
      label: category.label,
    })),
  ];
  const typeValue = filter.category ? CATEGORY_VALUE + filter.category : kind;
  const showTypeFilter = typeOptions.length > 1;
  const views: readonly {
    readonly view: InboxView;
    readonly label: string;
    readonly count?: number;
    readonly countLabel?: string;
  }[] = [
    {
      view: 'todo',
      label: t('inbox.views.todo', { defaultValue: 'Pending' }),
      count: pending,
      countLabel: t('inbox.pendingDecisions', {
        count: pending,
        defaultValue: '{{count}} waiting',
      }),
    },
    {
      view: 'unread',
      label: t('inbox.views.unread', { defaultValue: 'Unread' }),
      count: unread,
      countLabel: t('inbox.unreadCount', {
        count: unread,
        defaultValue: '{{count}} unread',
      }),
    },
    { view: 'all', label: t('inbox.views.all', { defaultValue: 'All' }) },
  ];
  // Each collection's group follows the category it names; one naming no category shown comes last.
  const shownIds = new Set(shown.map(({ category }) => category.id));
  const after = (id: string | null): ReactNode =>
    shownCollections
      .filter((category) => {
        const target =
          category.type === 'collection' ? category.after : undefined;
        return id === null
          ? target === undefined || !shownIds.has(target)
          : target === id;
      })
      .map((category) => (
        <CollectionSlot key={category.id}>
          {collections[category.id]?.group}
        </CollectionSlot>
      ));

  let content: ReactNode;
  if (selectedCollection) content = collections[selectedCollection.id]?.list;
  else if (query.isError && !loaded)
    content = (
      <div className='px-1'>
        <Alert variant='destructive'>
          <AlertCircleIcon />
          <AlertTitle>
            {t('inbox.loadFailed', {
              defaultValue: 'Unable to load the inbox',
            })}
          </AlertTitle>
          <AlertDescription>
            {t('inbox.loadFailedDescription', {
              defaultValue: 'Check your connection and try again.',
            })}
          </AlertDescription>
          <AlertAction>
            <Button
              variant='outline'
              size='sm'
              onClick={() => void query.refetch()}
            >
              {t('inbox.retry', { defaultValue: 'Retry' })}
            </Button>
          </AlertAction>
        </Alert>
      </div>
    );
  else if (!loaded)
    content = (
      <div
        role='status'
        aria-label={t('inbox.loading', { defaultValue: 'Loading' })}
        className='space-y-2 px-1'
      >
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className='h-16 w-full rounded-lg' />
        ))}
      </div>
    );
  // With pages left the list goes on loading instead: what the filter shows may be further down.
  else if (empty && !query.hasNextPage)
    content =
      kind === 'all' && !filter.category ? (
        <ListEmpty
          title={
            view === 'todo'
              ? t('inbox.empty.todo', {
                  defaultValue: 'Nothing waiting for you',
                })
              : view === 'unread'
                ? t('inbox.empty.unread', { defaultValue: 'All caught up' })
                : t('inbox.emptyAll', { defaultValue: 'Nothing here' })
          }
          description={t('inbox.emptyDescription', {
            defaultValue:
              'Notifications and requests sent to you show up here.',
          })}
        />
      ) : (
        <ListEmpty
          title={
            kind === 'all'
              ? t('inbox.emptyAll', { defaultValue: 'Nothing here' })
              : (shown[0]?.category.empty(t) ?? '')
          }
          description={t('inbox.noMatchDescription', {
            defaultValue: 'Clear the filter to see every type.',
          })}
          action={
            <Button
              variant='outline'
              size='sm'
              onClick={() => onFilter({ view, kind: 'all', category: null })}
            >
              {t('inbox.clearFilter', { defaultValue: 'Clear filter' })}
            </Button>
          }
        />
      );
  else
    content = (
      <div className='space-y-3'>
        {showFeeds ? feeds : null}
        {shown.map(({ category, entries }) => {
          const heading = `${idPrefix}-group-${category.id}`;
          const count = category.waits
            ? (waiting?.[category.id] ??
              entries.filter((entry) => entry.notice?.resolvedAt == null)
                .length)
            : entries.length;
          return (
            <CollectionSlot key={category.id}>
              {entries.length === 0 && kind === 'all' ? null : (
                <section aria-labelledby={heading} className='space-y-1'>
                  <h2
                    id={heading}
                    // Past the card's border, so it lines up with the cards' icons.
                    className='flex items-center gap-2 px-[calc(var(--spacing)*3+1px)] text-xs font-medium tracking-wider text-muted-foreground uppercase'
                  >
                    {category.title(t)}
                    {/* What still waits, as To do counts it; handled items stay listed in All but are not counted. */}
                    {count > 0 ? (
                      <span className='tabular-nums'>{count}</span>
                    ) : null}
                  </h2>
                  <ul aria-label={category.title(t)} className='space-y-0.5'>
                    {entries.map((entry) => (
                      <li key={entry.item.id}>
                        <InboxItemCard
                          entry={entry}
                          selected={entry.item.id === selectedId}
                          busy={busy}
                          fresh={fresh?.has(entry.item.id)}
                          onSelect={onSelect}
                          onOpen={onOpen}
                          onAction={onAction}
                        />
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {after(category.id)}
            </CollectionSlot>
          );
        })}
        {after(null)}
        {query.hasNextPage ? (
          <LoadMore
            key={`${view}:${kind}:${filter.category ?? ''}`}
            query={query}
            root={scrollerRef}
            label={t('inbox.loadMore', { defaultValue: 'Load more' })}
          />
        ) : null}
      </div>
    );

  return (
    <>
      {/* One row; the filter moves below the tabs where long labels leave it no room, such as in German on a phone. */}
      <div className='flex shrink-0 flex-wrap items-center justify-end gap-x-3 border-b bg-card pr-2 pl-5'>
        <Tabs
          className='flex-[1_0_auto]'
          value={view}
          onValueChange={(next: InboxView) =>
            onFilter({
              view: next,
              kind,
              category: next === 'todo' ? null : filter.category,
            })
          }
        >
          <TabsList
            variant='line'
            // The row's own border is the one line; the open tab's underline sits on it.
            className='w-full border-b-0!'
            aria-label={t('inbox.filters', { defaultValue: 'Inbox filters' })}
            data-testid={`${idPrefix}-views`}
          >
            {views.map((item) => (
              <TabsTrigger key={item.view} value={item.view}>
                {item.label}
                {item.count !== undefined ? (
                  // As the navigation menu counts: a plain span, since applications restyle every badge.
                  <span
                    className='inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-foreground/8 px-1.5 text-xs font-medium text-foreground tabular-nums dark:bg-foreground/15'
                    aria-label={item.countLabel}
                  >
                    {item.count}
                  </span>
                ) : null}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        {showTypeFilter || footer ? (
          <div className='flex shrink-0 items-center gap-2 py-1'>
            {showTypeFilter ? (
              <Select
                items={typeOptions}
                value={typeValue}
                onValueChange={(next: string | null) => {
                  if (!next) return;
                  if (next.startsWith(CATEGORY_VALUE))
                    onFilter({
                      view,
                      kind: 'all',
                      category: next.slice(CATEGORY_VALUE.length),
                    });
                  else onFilter({ view, kind: next, category: null });
                }}
              >
                <SelectTrigger
                  size='sm'
                  className='w-auto max-w-36 border-transparent text-muted-foreground hover:bg-muted hover:text-foreground aria-expanded:bg-muted'
                  aria-label={t('inbox.kinds.label', { defaultValue: 'Type' })}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className='w-auto max-w-[min(var(--container-sm),var(--available-width))] min-w-(--anchor-width) [&_[data-slot=select-item]>:first-child]:whitespace-normal'>
                  {kinds.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                  {offeredCategories.length ? (
                    <>
                      <SelectSeparator />
                      <SelectGroup>
                        <SelectLabel>
                          {t('inbox.notificationCategories', {
                            defaultValue: 'Notification categories',
                          })}
                        </SelectLabel>
                        {offeredCategories.map((category) => (
                          <SelectItem
                            key={category.key}
                            value={CATEGORY_VALUE + category.key}
                          >
                            <span
                              className={cn(
                                'flex flex-1 items-center justify-between gap-3',
                                // Only the selected option needs the room its check takes.
                                typeValue !== CATEGORY_VALUE + category.key &&
                                  '-mr-6',
                              )}
                            >
                              <span>{category.label}</span>
                              {category.unread > 0 ? (
                                <span
                                  aria-label={t('inbox.unreadCount', {
                                    count: category.unread,
                                    defaultValue: '{{count}} unread',
                                  })}
                                  className='text-xs text-muted-foreground'
                                >
                                  {category.unread}
                                </span>
                              ) : null}
                            </span>
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </>
                  ) : null}
                </SelectContent>
              </Select>
            ) : null}
            {footer}
          </div>
        ) : null}
      </div>
      {/* The scrollbar's room is always kept, and counted in the right padding, so the cards sit evenly. On iOS, whose
          scrollbars take no room, the padding makes up for it. */}
      <div
        ref={scrollerRef}
        className='min-h-0 flex-1 overflow-y-auto py-3 pr-0.5 pl-2 [scrollbar-gutter:stable] supports-[-webkit-touch-callout:none]:pr-2'
      >
        {content}
      </div>
      <p className='hidden shrink-0 items-center gap-3 border-t px-4 py-2 text-xs text-muted-foreground lg:flex'>
        <span className='inline-flex items-center gap-1'>
          <Kbd>J</Kbd>
          <Kbd>K</Kbd>
          {t('inbox.keyMove', { defaultValue: 'Move' })}
        </span>
        <span className='inline-flex items-center gap-1'>
          <Kbd>Enter</Kbd>
          {t('inbox.keyOpen', { defaultValue: 'Open' })}
        </span>
      </p>
    </>
  );
}

/**
 * Loads the next page once the list's end comes near, and again after each page until the list is filled or everything
 * is loaded, whether or not a page adds anything the filter shows. A page that fails is not asked for again by itself:
 * the button retries it, and loading goes on from there.
 */
function LoadMore({
  query,
  root,
  label,
}: {
  readonly query: InboxListQuery;
  readonly root: RefObject<HTMLElement | null>;
  readonly label: string;
}): ReactElement {
  const endRef = useRef<HTMLDivElement>(null);
  // The page last asked for: still the next one afterwards when it failed.
  const askedRef = useRef<string | null | undefined>(null);
  const queryRef = useRef(query);
  useEffect(() => {
    queryRef.current = query;
  });
  const idle = !query.isFetching && !query.isFetchingNextPage;
  const next = query.nextPageToken;
  useEffect(() => {
    // Observing anew after each page reports the end again when it is still in view.
    if (!idle || !endRef.current || typeof IntersectionObserver === 'undefined')
      return;
    const observer = new IntersectionObserver(
      (records) => {
        if (!records.some((record) => record.isIntersecting)) return;
        if (askedRef.current === next) return;
        askedRef.current = next;
        void queryRef.current.fetchNextPage();
      },
      { root: root.current, rootMargin: '0px 0px 200px 0px' },
    );
    observer.observe(endRef.current);
    return () => observer.disconnect();
  }, [idle, next, root]);
  return (
    <div ref={endRef} className='flex justify-center pt-1'>
      <Button
        variant='ghost'
        size='sm'
        disabled={query.isFetchingNextPage}
        onClick={() => void query.fetchNextPage()}
      >
        {query.isFetchingNextPage ? <Spinner data-icon='inline-start' /> : null}
        {label}
      </Button>
    </div>
  );
}

function ListEmpty({
  title,
  description,
  action,
}: {
  readonly title: string;
  readonly description: string;
  readonly action?: ReactNode;
}): ReactElement {
  return (
    <Empty className='mx-1 min-h-48'>
      <EmptyHeader>
        <EmptyMedia variant='icon'>
          <InboxIcon />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      {action ? <EmptyContent>{action}</EmptyContent> : null}
    </Empty>
  );
}

/** A group of the list, followed by what comes right after it. */
function CollectionSlot({
  children,
}: {
  readonly children: ReactNode;
}): ReactElement {
  return <>{children}</>;
}
