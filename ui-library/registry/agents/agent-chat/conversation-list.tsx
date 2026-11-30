/**
 * The viewer's conversations for the chat workspace's list column: the title with New, a search over titles and
 * messages, the segments All / Waiting for you / Running with their counts, then the conversations by date, each with
 * its agent, time, a line of "agent · newest message" and a status dot; below them the snapshots others shared with
 * the viewer, and at the foot the archived ones. A row's actions (archive, restore, delete) show on hover and focus.
 *
 * An application adds what only it knows through narrow slots: `row.extra` (the line under the title in place of the
 * preview), `row.facts` (what else makes a row wait for the viewer or count as running), `row.status` (a status in
 * place of the dot), `filters` with `filter` (more filters, such as a project), and `heading` (such as a switch between
 * kinds of sessions).
 */
import {
  AgentAvatar,
  chatIsRunning,
  useAgentText,
  useConversationActions,
  useConversationList,
  useSharedConversations,
} from '@nocobase/app-plugin-agents/client/chat';
import type {
  ConversationMode,
  ConversationSummary,
  ReceivedConversationShare,
} from '@nocobase/app-plugin-agents/shared/conversations';
import { useTranslation } from '@nocobase/i18n/client';
import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  ArrowLeftIcon,
  PanelLeftCloseIcon,
  SearchIcon,
  Share2Icon,
  SquarePenIcon,
  Trash2Icon,
} from 'lucide-react';
import {
  useEffect,
  useMemo,
  useState,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { cn } from 'cn';
import { Button } from '#components/ui/button';
import { Input } from '#components/ui/input';
import { Skeleton } from '#components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '#components/ui/tabs';
import { LoadError } from './chat-ui.js';
import { DeleteConversationDialog } from './delete-conversation.js';
import { useChatTranslation } from './chat-i18n.js';
import {
  conversationStatus,
  DATE_GROUPS,
  dateGroup,
} from './history-groups.js';
import { StatusDot } from './status-dot.js';

type Filter = 'all' | 'waiting' | 'active';
const FILTERS: readonly Filter[] = ['all', 'waiting', 'active'];
const FILTER_LABELS = {
  all: 'chat.panel.list.all',
  waiting: 'chat.panel.list.waiting',
  active: 'chat.panel.list.running',
} as const;

/** A time of day today, "yesterday" and a weekday this week, a date before. */
function shortTime(at: string, locale: string): string {
  const group = dateGroup(at);
  const options: Intl.DateTimeFormatOptions =
    group === 'today'
      ? { hour: '2-digit', minute: '2-digit' }
      : group === 'yesterday' || group === 'week'
        ? { weekday: 'short' }
        : { month: 'short', day: 'numeric' };
  return new Intl.DateTimeFormat(locale, options).format(new Date(at));
}

/** What an application adds to a row. */
export interface ConversationRowSlots {
  /** A line under the title in place of the preview, such as the work the conversation drives. */
  readonly extra?:
    ((conversation: ConversationSummary) => ReactNode) | undefined;
  /** What else makes the row wait for the viewer, or count as running. */
  readonly facts?:
    | ((conversation: ConversationSummary) => {
        readonly needsMe?: boolean;
        readonly active?: boolean;
      })
    | undefined;
  /** A status in place of the default dot; undefined keeps the default. */
  readonly status?:
    ((conversation: ConversationSummary) => ReactNode | undefined) | undefined;
}

export interface ConversationListProps {
  readonly activeId: string | null;
  readonly onOpen: (conversationId: string) => void;
  readonly onNew: () => void;
  /** Replaces the title above the search, such as tabs between kinds of sessions. */
  readonly heading?: ReactNode;
  /** After New, such as a panel's Close. */
  readonly headerActions?: ReactNode;
  /** Folds the list to a rail; without it the list has no fold button. */
  readonly onFold?: (() => void) | undefined;
  readonly row?: ConversationRowSlots | undefined;
  /** More filters under the default ones; `filter` applies them. */
  readonly filters?: ReactNode;
  readonly filter?:
    ((conversation: ConversationSummary) => boolean) | undefined;
  /** Only this kind of agent's conversations; all of them when null. */
  readonly mode?: ConversationMode | null | undefined;
  readonly className?: string;
}

interface Facts {
  readonly offline: boolean;
  readonly needsMe: boolean;
  readonly active: boolean;
}

export function ConversationList({
  activeId,
  onOpen,
  onNew,
  heading,
  headerActions,
  onFold,
  row,
  filters,
  filter: extraFilter,
  mode,
  className,
}: ConversationListProps): ReactElement {
  const { t } = useChatTranslation();
  const { i18n } = useTranslation();
  const [archived, setArchived] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => {
    const timer = window.setTimeout(() => setQ(text.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [text]);
  const query = useConversationList({
    archived,
    include: 'preview',
    ...(mode ? { mode } : {}),
    ...(q ? { q } : {}),
  });
  // Shared snapshots are listed beside every kind of conversation, but not among the archived or a search's matches.
  const showShared = !archived && !mode && !q && filter === 'all';
  const shared = useSharedConversations(showShared);
  const actions = useConversationActions();
  const conversations = useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data],
  );
  const facts = new Map<string, Facts>(
    conversations.map((conversation) => {
      const more = row?.facts?.(conversation) ?? {};
      return [
        conversation.id,
        {
          offline: Boolean(
            conversation.runner && conversation.runner.status !== 'online',
          ),
          needsMe:
            Boolean(conversation.needsYou) ||
            !conversation.read ||
            Boolean(more.needsMe),
          active: chatIsRunning(conversation) || Boolean(more.active),
        },
      ];
    }),
  );
  const counts = { all: 0, waiting: 0, active: 0 };
  for (const fact of facts.values()) {
    if (fact.needsMe) counts.waiting += 1;
    if (fact.active) counts.active += 1;
  }
  const title = (conversation: ConversationSummary): string =>
    conversation.title?.trim() || t('chat.untitled');
  const shown = conversations.filter((conversation) => {
    const fact = facts.get(conversation.id)!;
    if (filter === 'waiting' && !fact.needsMe) return false;
    if (filter === 'active' && !fact.active) return false;
    return archived || !extraFilter || extraFilter(conversation);
  });
  const sharedItems = showShared ? (shared.data ?? []) : [];

  return (
    <section
      className={cn(
        '@container/session-list flex h-full min-h-0 w-full min-w-0 flex-col',
        className,
      )}
      aria-label={t('chat.list.label')}
      aria-busy={query.isFetching}
      data-testid='session-list'
    >
      <div className='flex flex-col gap-2.5 px-3 pt-3 pb-2'>
        <div className='flex min-h-8 items-center gap-2'>
          {archived && (
            <Button
              variant='ghost'
              size='icon-sm'
              className='shrink-0'
              aria-label={t('chat.list.back')}
              title={t('chat.list.back')}
              onClick={() => setArchived(false)}
            >
              <ArrowLeftIcon />
            </Button>
          )}
          {heading && !archived ? (
            <div className='min-w-0 flex-1'>{heading}</div>
          ) : (
            <h2 className='min-w-0 flex-1 truncate text-base font-semibold'>
              {archived ? t('chat.panel.page.archived') : t('chat.list.label')}
            </h2>
          )}
          <Button
            size='sm'
            className='shrink-0'
            onClick={() => {
              setArchived(false);
              onNew();
            }}
            data-testid='chat-new-conversation'
          >
            <SquarePenIcon data-icon='inline-start' />
            {t('chat.newConversation')}
          </Button>
          {headerActions}
          {onFold && (
            <Button
              variant='ghost'
              size='icon-sm'
              className='shrink-0'
              aria-label={t('chat.history.fold')}
              title={t('chat.history.fold')}
              onClick={onFold}
              data-testid='session-list-fold'
            >
              <PanelLeftCloseIcon />
            </Button>
          )}
        </div>
        <div className='relative'>
          <SearchIcon
            className='pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground'
            aria-hidden='true'
          />
          <Input
            type='search'
            className='pl-8'
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={t('chat.panel.list.search')}
            aria-label={t('chat.panel.list.search')}
          />
        </div>
        {!archived && (
          <Tabs
            value={filter}
            onValueChange={(next: Filter) => setFilter(next)}
          >
            <TabsList className='w-full' aria-label={t('chat.list.filters')}>
              {FILTERS.map((value) => (
                <TabsTrigger
                  key={value}
                  value={value}
                  className='flex-1 gap-1'
                  data-testid={`session-filter-${value}`}
                >
                  {t(FILTER_LABELS[value])}
                  {value !== 'all' && counts[value] > 0 ? (
                    <span className='text-xs text-muted-foreground tabular-nums'>
                      {counts[value]}
                    </span>
                  ) : null}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        )}
        {!archived ? filters : null}
      </div>

      <div className='min-h-0 flex-1 overflow-y-auto px-2 pb-2'>
        {query.isError && !query.data ? (
          <LoadError
            title={t('chat.history.loadFailed')}
            error={query.error}
            onRetry={() => void query.refetch()}
          />
        ) : query.isPending ? (
          <div
            role='status'
            aria-label={t('chat.loading')}
            className='flex flex-col gap-2 p-2'
          >
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} className='h-12' />
            ))}
          </div>
        ) : shown.length === 0 && sharedItems.length === 0 ? (
          <p
            className='p-3 text-sm text-muted-foreground'
            data-testid='session-list-empty'
          >
            {conversations.length === 0 && !q
              ? archived
                ? t('chat.history.noArchived')
                : t('chat.panel.list.empty')
              : t('chat.panel.list.noMatch')}
          </p>
        ) : (
          DATE_GROUPS.map((group) => {
            const rows = shown.filter(
              (conversation) => dateGroup(conversation.lastMessageAt) === group,
            );
            if (rows.length === 0) return null;
            const heading = t(`chat.panel.list.${group}`);
            return (
              <section key={group} aria-label={heading}>
                <h3 className='px-2 pt-3 pb-1 text-xs font-normal text-muted-foreground'>
                  {heading}
                </h3>
                {rows.map((conversation) => (
                  <ConversationRow
                    key={conversation.id}
                    conversation={conversation}
                    title={title(conversation)}
                    facts={facts.get(conversation.id)!}
                    active={conversation.id === activeId}
                    locale={i18n.language}
                    slots={row}
                    onOpen={() => onOpen(conversation.id)}
                    onArchive={() =>
                      actions.archive.mutate({
                        id: conversation.id,
                        archived: !conversation.archivedAt,
                      })
                    }
                  />
                ))}
              </section>
            );
          })
        )}
        {query.hasNextPage && (
          <Button
            variant='ghost'
            size='sm'
            className='w-full'
            disabled={query.isFetchingNextPage}
            onClick={() => void query.fetchNextPage()}
          >
            {t('chat.history.more')}
          </Button>
        )}
        {sharedItems.length ? (
          <section
            aria-label={t('chat.panel.page.shared')}
            data-testid='session-list-shared'
          >
            <h3 className='px-2 pt-3 pb-1 text-xs font-normal text-muted-foreground'>
              {t('chat.panel.page.shared')}
            </h3>
            {sharedItems.map((item) => (
              <SharedRow
                key={item.conversationId}
                item={item}
                active={item.conversationId === activeId}
                locale={i18n.language}
                onOpen={() => onOpen(item.conversationId)}
              />
            ))}
          </section>
        ) : null}
      </div>

      {!archived && (
        <div className='border-t px-2 py-1.5'>
          <button
            type='button'
            onClick={() => setArchived(true)}
            className='inline-flex h-8 w-full min-w-0 items-center gap-2 rounded-md px-2 text-sm whitespace-nowrap text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none'
            data-testid='session-list-archived'
          >
            <ArchiveIcon className='size-4 shrink-0' aria-hidden='true' />
            <span className='truncate'>{t('chat.panel.page.archived')}</span>
          </button>
        </div>
      )}
    </section>
  );
}

const rowClass = (active: boolean): string =>
  cn(
    'group relative flex cursor-pointer items-start gap-2.5 rounded-lg px-2 py-2 outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset',
    active ? 'bg-accent' : 'hover:bg-muted',
  );

function ConversationRow({
  conversation,
  title,
  facts,
  active,
  locale,
  slots,
  onOpen,
  onArchive,
}: {
  readonly conversation: ConversationSummary;
  readonly title: string;
  readonly facts: Facts;
  readonly active: boolean;
  readonly locale: string;
  readonly slots: ConversationRowSlots | undefined;
  readonly onOpen: () => void;
  readonly onArchive: () => void;
}): ReactElement {
  const { t } = useChatTranslation();
  const agentText = useAgentText();
  const agent = agentText.name(conversation.agent) ?? t('chat.agentGone');
  const restoring = conversation.archivedAt !== null;
  const [deleting, setDeleting] = useState(false);
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter') onOpen();
  };
  const extra = slots?.extra?.(conversation);
  const custom = slots?.status?.(conversation);
  const status =
    custom !== undefined ? (
      custom
    ) : (
      <RowStatus facts={facts} conversation={conversation} />
    );
  const preview = conversation.preview?.trim();
  return (
    <div
      role='link'
      tabIndex={0}
      aria-current={active ? 'page' : undefined}
      onClick={onOpen}
      onKeyDown={onKeyDown}
      data-conversation={conversation.id}
      className={rowClass(active)}
    >
      <AgentAvatar name={agent} size='sm' className='mt-0.5' />
      <div className='flex min-w-0 flex-1 flex-col gap-0.5'>
        <div className='flex min-w-0 items-baseline gap-2'>
          <span
            className={cn(
              'min-w-0 flex-1 truncate text-sm',
              conversation.read ? 'font-medium' : 'font-semibold',
            )}
            title={title}
          >
            {title}
          </span>
          <span className='shrink-0 text-xs whitespace-nowrap text-muted-foreground tabular-nums group-focus-within:invisible group-hover:invisible'>
            {shortTime(conversation.lastMessageAt, locale)}
          </span>
        </div>
        <div className='flex min-w-0 items-center gap-2 text-xs text-muted-foreground'>
          <span className='min-w-0 flex-1 truncate'>
            {extra != null ? extra : preview ? `${agent} · ${preview}` : agent}
          </span>
          {status != null ? (
            <span className='flex shrink-0 items-center'>{status}</span>
          ) : null}
        </div>
      </div>
      {deleting ? (
        <span onClick={(event) => event.stopPropagation()}>
          <DeleteConversationDialog
            conversation={conversation}
            open={deleting}
            onOpenChange={setDeleting}
          />
        </span>
      ) : null}
      <div className='absolute top-1.5 right-2 hidden items-center gap-1 group-focus-within:flex group-hover:flex'>
        {restoring ? (
          <button
            type='button'
            onClick={(event) => {
              event.stopPropagation();
              setDeleting(true);
            }}
            aria-label={t('chat.delete')}
            title={t('chat.delete')}
            className='inline-flex size-6 items-center justify-center rounded-[5px] border bg-card text-muted-foreground hover:text-destructive'
            data-testid='session-delete'
          >
            <Trash2Icon className='size-3.5' />
          </button>
        ) : null}
        <button
          type='button'
          onClick={(event) => {
            event.stopPropagation();
            onArchive();
          }}
          aria-label={restoring ? t('chat.list.restore') : t('chat.archive')}
          title={restoring ? t('chat.list.restore') : t('chat.archive')}
          className='inline-flex size-6 items-center justify-center rounded-[5px] border bg-card text-muted-foreground hover:text-foreground'
        >
          {restoring ? (
            <ArchiveRestoreIcon className='size-3.5' />
          ) : (
            <ArchiveIcon className='size-3.5' />
          )}
        </button>
      </div>
    </div>
  );
}

/** The row's one status as a dot: offline, waiting, running or failed, else an unread dot. */
function RowStatus({
  facts,
  conversation,
}: {
  readonly facts: Facts;
  readonly conversation: ConversationSummary;
}): ReactElement | null {
  const { t } = useChatTranslation();
  if (facts.offline)
    return (
      <span
        role='img'
        aria-label={t('chat.list.offline')}
        title={t('chat.list.offline')}
        className='size-2 rounded-full border-[1.5px] border-muted-foreground'
      />
    );
  const status = conversationStatus(conversation);
  if (status) return <StatusDot status={status} />;
  if (!conversation.read)
    return (
      <span
        role='img'
        aria-label={t('chat.history.unread')}
        className='size-2 rounded-full bg-primary'
        data-testid='session-unread'
      />
    );
  return null;
}

function SharedRow({
  item,
  active,
  locale,
  onOpen,
}: {
  readonly item: ReceivedConversationShare;
  readonly active: boolean;
  readonly locale: string;
  readonly onOpen: () => void;
}): ReactElement {
  const { t } = useChatTranslation();
  const title = item.title?.trim() || t('chat.untitled');
  return (
    <div
      role='link'
      tabIndex={0}
      aria-current={active ? 'page' : undefined}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === 'Enter') onOpen();
      }}
      data-shared-conversation={item.conversationId}
      className={rowClass(active)}
    >
      <span className='mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground'>
        <Share2Icon className='size-3.5' aria-hidden='true' />
      </span>
      <div className='flex min-w-0 flex-1 flex-col gap-0.5'>
        <div className='flex min-w-0 items-baseline gap-2'>
          <span
            className='min-w-0 flex-1 truncate text-sm font-medium'
            title={title}
          >
            {title}
          </span>
          <span className='shrink-0 text-xs whitespace-nowrap text-muted-foreground tabular-nums'>
            {shortTime(item.updatedAt, locale)}
          </span>
        </div>
        <span className='truncate text-xs text-muted-foreground'>
          {t('chat.panel.page.sharedBy', {
            name: item.sharedBy ?? t('chat.panel.page.someone'),
          })}
        </span>
      </div>
    </div>
  );
}
