/**
 * The viewer's conversations, newest message first, grouped by day, for the chat workspace: search over titles and
 * messages (on the server), filters by agent and by where a conversation started, All / Needs me / In progress with
 * counts, unread dots, the agent and what waits for the viewer on each row, and each row's actions (archive on hover or
 * E; rename, share, archive or restore and delete in its menu), with the switch between open and archived ones at the
 * foot.
 * An application adds what only it knows through narrow slots: `row.extra` (a line under the title),
 * `row.facts` (what else makes a row need the viewer or count as in progress), `row.status` (a status in place of the
 * default one), `filters` with `filter` (more filters, such as a project), and `heading` (such as a switch between
 * kinds of sessions).
 */
import {
  agentsOfMode,
  chatIsRunning,
  useAgentText,
  useChatAgents,
  useConversationActions,
  useConversationList,
  useConversationSources,
} from '@nocobase/app-plugin-agents/client/chat';
import {
  CONVERSATION_TITLE_MAX,
  PANEL_SOURCE,
  type ConversationListQuery,
  type ConversationMode,
  type ConversationSummary,
} from '@nocobase/app-plugin-agents/shared/conversations';
import { useTranslation } from '@nocobase/i18n/client';
import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  ArrowLeftIcon,
  MoreHorizontalIcon,
  ChevronsLeftIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  Share2Icon,
  Trash2Icon,
} from 'lucide-react';
import {
  useEffect,
  useId,
  useMemo,
  useState,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { cn } from 'cn';
import { Button } from '#components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#components/ui/dropdown-menu';
import { Input } from '#components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#components/ui/select';
import { Skeleton } from '#components/ui/skeleton';
import { LoadError } from './chat-ui.js';
import { DeleteConversationDialog } from './delete-conversation.js';
import { ShareConversation } from './share-conversation.js';
import { useChatTranslation } from './chat-i18n.js';

const ALL = '__all__';

type Filter = 'all' | 'waiting' | 'active';
type DayGroup = 'today' | 'yesterday' | 'week' | 'earlier';
const DAY_GROUPS: readonly DayGroup[] = [
  'today',
  'yesterday',
  'week',
  'earlier',
];

function dayGroup(at: string, now: Date = new Date()): DayGroup {
  const day = (date: Date): number =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const days = Math.round((day(now) - day(new Date(at))) / 86_400_000);
  return days <= 0
    ? 'today'
    : days === 1
      ? 'yesterday'
      : days < 7
        ? 'week'
        : 'earlier';
}

/** A time of day today and yesterday, a weekday this week, a date before. */
function shortTime(at: string, locale: string): string {
  const group = dayGroup(at);
  const options: Intl.DateTimeFormatOptions =
    group === 'today' || group === 'yesterday'
      ? { hour: '2-digit', minute: '2-digit' }
      : group === 'week'
        ? { weekday: 'short', hour: '2-digit', minute: '2-digit' }
        : { month: 'short', day: 'numeric' };
  return new Intl.DateTimeFormat(locale, options).format(new Date(at));
}

/** What an application adds to a row. */
export interface ConversationRowSlots {
  /** A line under the title, such as the work the conversation drives. */
  readonly extra?:
    ((conversation: ConversationSummary) => ReactNode) | undefined;
  /** What else makes the row need the viewer, or count as in progress. */
  readonly facts?:
    | ((conversation: ConversationSummary) => {
        readonly needsMe?: boolean;
        readonly active?: boolean;
      })
    | undefined;
  /** A status in place of the default one; undefined keeps the default. */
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
  /** After a conversation was deleted from its row, such as leaving it when it was the open one. */
  readonly onDeleted?: ((conversationId: string) => void) | undefined;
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
  onDeleted,
  className,
}: ConversationListProps): ReactElement {
  const { t } = useChatTranslation();
  const { i18n } = useTranslation();
  const agents = useChatAgents();
  const sources = useConversationSources();
  const agentText = useAgentText();
  const [archived, setArchived] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  const [agentId, setAgentId] = useState(ALL);
  const [source, setSource] = useState(ALL);
  // A filter by the other mode's agent would hide every row.
  const [seenMode, setSeenMode] = useState(mode);
  if (seenMode !== mode) {
    setSeenMode(mode);
    setAgentId(ALL);
  }
  // The search runs on the server, over titles and messages, once typing pauses.
  useEffect(() => {
    const timer = window.setTimeout(() => setQ(text.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [text]);
  const bySource = !mode;
  // The online agent is one: a filter by agent would choose nothing.
  const byAgent = mode !== 'online';
  const listQuery: ConversationListQuery = {
    archived,
    ...(q ? { q } : {}),
    ...(mode ? { mode } : {}),
    ...(byAgent && agentId !== ALL ? { agentId } : {}),
    ...(bySource && source !== ALL ? { source } : {}),
  };
  const query = useConversationList(listQuery);
  const actions = useConversationActions();
  // While the other side's first page loads, the previous one is not shown as if it were this one.
  const [settledArchived, setSettledArchived] = useState(archived);
  if (!query.isPlaceholderData && query.data && settledArchived !== archived)
    setSettledArchived(archived);
  const switching = query.isPlaceholderData && settledArchived !== archived;
  const conversations = useMemo(
    () =>
      switching ? [] : (query.data?.pages.flatMap((page) => page.items) ?? []),
    [query.data, switching],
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
  const counts = { waiting: 0, active: 0 };
  for (const fact of facts.values()) {
    if (fact.needsMe) counts.waiting += 1;
    if (fact.active) counts.active += 1;
  }
  const title = (conversation: ConversationSummary): string =>
    conversation.title?.trim() || t('chat.untitled');
  const shown = conversations.filter((conversation) => {
    const fact = facts.get(conversation.id)!;
    if (!archived && filter === 'waiting' && !fact.needsMe) return false;
    if (!archived && filter === 'active' && !fact.active) return false;
    return !(!archived && extraFilter && !extraFilter(conversation));
  });
  const searched =
    Boolean(q) || (byAgent && agentId !== ALL) || (bySource && source !== ALL);
  const listed = mode
    ? agentsOfMode(agents.data ?? [], mode)
    : (agents.data ?? []);
  const agentItems = [
    { value: ALL, label: t('chat.history.allAgents') },
    ...listed.map((agent) => ({
      value: agent.id,
      label: agentText.name(agent),
    })),
  ];
  const sourceItems = [
    { value: ALL, label: t('chat.history.allSources') },
    { value: PANEL_SOURCE, label: t('chat.sources.panel') },
    ...sources.map((item) => ({ value: item.key, label: item.label })),
  ];
  const selectContent =
    'w-auto max-w-[min(var(--container-sm),var(--available-width))] min-w-(--anchor-width) [&_[data-slot=select-item]>:first-child]:whitespace-normal';

  return (
    <section
      className={cn(
        '@container/session-list flex h-full min-h-0 w-full min-w-0 flex-col',
        className,
      )}
      aria-label={t('chat.list.label')}
      aria-busy={query.isFetching}
      data-testid='session-list'
      data-archived={archived ? '' : undefined}
    >
      <div className='flex flex-col gap-2.5 px-3.5 pt-3.5 pb-2'>
        <div className='flex items-center gap-1'>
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
              {archived ? t('chat.list.archivedTitle') : t('chat.list.label')}
            </h2>
          )}
          <Button
            variant='ghost'
            size='icon-sm'
            className='shrink-0'
            aria-label={t('chat.newConversation')}
            title={t('chat.newConversation')}
            onClick={() => {
              setArchived(false);
              onNew();
            }}
            data-testid='chat-new-conversation'
          >
            <PlusIcon />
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
              <ChevronsLeftIcon />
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
            className='h-8 bg-card pl-8 text-base md:text-sm'
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={t('chat.history.search')}
            aria-label={t('chat.history.search')}
            data-testid='session-list-search'
          />
        </div>
        {byAgent || bySource ? (
          <div className='flex min-w-0 flex-wrap items-center gap-1.5'>
            {byAgent ? (
              <Select
                items={agentItems}
                value={agentId}
                onValueChange={(next: string | null) => setAgentId(next ?? ALL)}
              >
                <SelectTrigger
                  size='sm'
                  className='h-7.5 max-w-40 min-w-0 text-xs'
                  aria-label={t('chat.history.agent')}
                  data-testid='session-list-agent'
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className={selectContent}>
                  {agentItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}
            {bySource ? (
              <Select
                items={sourceItems}
                value={source}
                onValueChange={(next: string | null) => setSource(next ?? ALL)}
              >
                <SelectTrigger
                  size='sm'
                  className='h-7.5 max-w-40 min-w-0 text-xs'
                  aria-label={t('chat.history.source')}
                  data-testid='session-list-source'
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className={selectContent}>
                  {sourceItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}
          </div>
        ) : null}
        {!archived && (
          <div
            className='flex flex-wrap gap-1'
            role='group'
            aria-label={t('chat.list.filters')}
          >
            {(['all', 'waiting', 'active'] as const).map((value) => {
              const label =
                value === 'all'
                  ? t('chat.list.all')
                  : t(`chat.list.${value}`, { count: counts[value] });
              return (
                <button
                  key={value}
                  type='button'
                  aria-pressed={filter === value}
                  title={label}
                  onClick={() => setFilter(value)}
                  className={cn(
                    'h-7.5 max-w-full truncate rounded-full border px-2.5 text-xs whitespace-nowrap',
                    filter === value
                      ? 'border-transparent bg-accent font-medium text-accent-foreground'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>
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
        ) : query.isPending || switching ? (
          <div
            role='status'
            aria-label={t('chat.loading')}
            className='flex flex-col gap-2 p-2'
          >
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} className='h-12' />
            ))}
          </div>
        ) : shown.length === 0 ? (
          <p
            className='p-3 text-sm text-muted-foreground'
            data-testid='session-list-empty'
          >
            {conversations.length === 0 && !searched
              ? archived
                ? t('chat.history.noArchived')
                : t('chat.history.empty')
              : t('chat.history.noMatch')}
          </p>
        ) : (
          DAY_GROUPS.map((group) => {
            const rows = shown.filter(
              (conversation) => dayGroup(conversation.lastMessageAt) === group,
            );
            if (rows.length === 0) return null;
            return (
              <div key={group}>
                <h3 className='px-2.5 pt-3 pb-1 text-xs font-normal text-muted-foreground'>
                  {t(`chat.list.${group}`)}
                </h3>
                {rows.map((conversation) => (
                  <ConversationRow
                    key={conversation.id}
                    conversation={conversation}
                    title={title(conversation)}
                    agentName={
                      agentText.name(conversation.agent) ?? t('chat.agentGone')
                    }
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
                    onRename={(next) =>
                      actions.rename.mutate({
                        id: conversation.id,
                        title: next,
                      })
                    }
                    onDeleted={() => onDeleted?.(conversation.id)}
                  />
                ))}
              </div>
            );
          })
        )}
        {query.isError && query.data && !switching ? (
          // A failed page after others loaded: the rows stay, with the failure and a retry under them.
          <LoadError
            title={t('chat.history.loadFailed')}
            error={query.error}
            onRetry={() =>
              void (query.isFetchNextPageError
                ? query.fetchNextPage()
                : query.refetch())
            }
          />
        ) : null}
        {query.hasNextPage && !switching && !query.isFetchNextPageError && (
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
      </div>

      <div className='flex items-center gap-1 border-t px-2 py-2'>
        <button
          type='button'
          title={archived ? t('chat.list.back') : t('chat.list.archivedTitle')}
          aria-pressed={archived}
          onClick={() => setArchived(!archived)}
          data-testid='session-list-archived'
          className={cn(
            'inline-flex h-8 min-w-0 items-center gap-1.5 rounded-md px-2 text-xs whitespace-nowrap text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
            archived && 'bg-muted text-foreground',
          )}
        >
          <ArchiveIcon className='size-4 shrink-0' />
          <span className='truncate'>{t('chat.list.archivedTitle')}</span>
        </button>
        {!archived && (
          <span className='ml-auto hidden shrink-0 items-center gap-1 text-xs whitespace-nowrap text-muted-foreground @min-[220px]/session-list:inline-flex'>
            <kbd className='rounded-[3px] border bg-card px-1 font-sans text-[10.5px]'>
              E
            </kbd>
            {t('chat.archive')}
          </span>
        )}
      </div>
    </section>
  );
}

function ConversationRow({
  conversation,
  title,
  agentName,
  facts,
  active,
  locale,
  slots,
  onOpen,
  onArchive,
  onRename,
  onDeleted,
}: {
  readonly conversation: ConversationSummary;
  readonly title: string;
  readonly agentName: string;
  readonly facts: Facts;
  readonly active: boolean;
  readonly locale: string;
  readonly slots: ConversationRowSlots | undefined;
  readonly onOpen: () => void;
  readonly onArchive: () => void;
  readonly onRename: (title: string) => void;
  readonly onDeleted: () => void;
}): ReactElement {
  const { t } = useChatTranslation();
  const metaId = useId();
  const restoring = conversation.archivedAt !== null;
  const [deleting, setDeleting] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(conversation.title ?? '');
  const save = (): void => {
    setRenaming(false);
    const next = draft.trim().slice(0, CONVERSATION_TITLE_MAX);
    if (next && next !== conversation.title) onRename(next);
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    if (
      (event.key === 'e' || event.key === 'E') &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey
    ) {
      event.preventDefault();
      onArchive();
    }
  };
  const extra = slots?.extra?.(conversation);
  const custom = slots?.status?.(conversation);
  const status =
    custom !== undefined ? (
      custom
    ) : (
      <StatusChip facts={facts} conversation={conversation} />
    );
  return (
    // The row's open button covers it; its actions sit beside the button, never inside it.
    <div
      data-conversation={conversation.id}
      className={cn(
        'group relative rounded-lg',
        // The navigation's own colors for the current and the hovered item.
        active
          ? 'bg-sidebar-primary text-sidebar-primary-foreground'
          : 'hover:bg-sidebar-accent',
      )}
    >
      {renaming ? (
        <div className='px-1.5 py-2'>
          <Input
            autoFocus
            value={draft}
            maxLength={CONVERSATION_TITLE_MAX}
            className='h-8'
            aria-label={t('chat.rename')}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={save}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                event.preventDefault();
                save();
              } else if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                setRenaming(false);
              }
            }}
          />
        </div>
      ) : (
        <>
          <button
            type='button'
            aria-current={active ? 'page' : undefined}
            aria-describedby={metaId}
            onClick={onOpen}
            onKeyDown={onKeyDown}
            className='absolute inset-0 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset'
            data-testid='session-row'
          >
            <span className='sr-only'>{title}</span>
          </button>
          <div className='pointer-events-none relative flex flex-col gap-1.5 px-2.5 pt-2.5 pb-3 [&_a]:pointer-events-auto [&_button]:pointer-events-auto'>
            <div className='flex items-baseline gap-2'>
              <span
                className='min-w-0 flex-1 truncate text-sm font-medium'
                title={title}
                aria-hidden='true'
              >
                {title}
              </span>
              {/* After the title, so every row's title starts at the same place. */}
              {!conversation.read && (
                <span
                  role='img'
                  aria-label={t('chat.history.unread')}
                  className='size-2 shrink-0 self-center rounded-full bg-primary'
                  data-testid='session-unread'
                />
              )}
              <span className='shrink-0 text-xs whitespace-nowrap text-muted-foreground tabular-nums group-focus-within:invisible group-hover:invisible pointer-coarse:invisible'>
                {shortTime(conversation.lastMessageAt, locale)}
              </span>
            </div>
            <div
              id={metaId}
              className='flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground'
            >
              <span
                className='min-w-0 truncate'
                data-testid='session-agent'
                title={agentName}
              >
                {agentName}
              </span>
              {extra != null ? (
                <span className='flex min-w-0 items-center gap-1.5'>
                  {extra}
                </span>
              ) : null}
              {status != null ? (
                <span className='ml-auto flex shrink-0 items-center gap-1.5'>
                  {status}
                </span>
              ) : null}
            </div>
          </div>
          <div className='absolute top-2 right-2 hidden items-center gap-1 group-focus-within:flex group-hover:flex has-[[data-popup-open]]:flex pointer-coarse:flex'>
            <button
              type='button'
              onClick={onArchive}
              aria-label={`${restoring ? t('chat.list.restore') : t('chat.archive')}: ${title}`}
              title={restoring ? t('chat.list.restore') : t('chat.archive')}
              className='group/archive inline-flex h-6 min-w-6 items-center justify-center gap-1 rounded-[5px] border bg-card px-1 text-xs text-muted-foreground hover:text-foreground'
              data-testid='session-archive'
            >
              {restoring ? (
                <ArchiveRestoreIcon className='size-3.5' />
              ) : (
                <ArchiveIcon className='size-3.5' />
              )}
              <span className='hidden pr-0.5 group-hover/archive:inline group-focus-visible/archive:inline'>
                {restoring ? t('chat.list.restore') : t('chat.archive')}
              </span>
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <button
                    type='button'
                    aria-label={t('chat.history.actions', { title })}
                    className='inline-flex size-6 items-center justify-center rounded-[5px] border bg-card text-muted-foreground hover:text-foreground'
                    data-testid='session-actions'
                  />
                }
              >
                <MoreHorizontalIcon className='size-3.5' />
              </DropdownMenuTrigger>
              <DropdownMenuContent align='end' className='w-auto min-w-40'>
                <DropdownMenuGroup>
                  <DropdownMenuItem
                    onClick={() => {
                      setDraft(conversation.title ?? '');
                      setRenaming(true);
                    }}
                  >
                    <PencilIcon />
                    {t('chat.rename')}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setSharing(true)}>
                    <Share2Icon />
                    {t('chat.sharing.share')}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={onArchive}>
                    {restoring ? <ArchiveRestoreIcon /> : <ArchiveIcon />}
                    {restoring ? t('chat.list.restore') : t('chat.archive')}
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant='destructive'
                  onClick={() => setDeleting(true)}
                  data-testid='session-delete'
                >
                  <Trash2Icon />
                  {t('chat.delete')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </>
      )}
      {sharing ? (
        <ShareConversation
          conversationId={conversation.id}
          open={sharing}
          onOpenChange={setSharing}
        />
      ) : null}
      {deleting ? (
        <DeleteConversationDialog
          conversation={conversation}
          open={deleting}
          onOpenChange={setDeleting}
          onDeleted={onDeleted}
        />
      ) : null}
    </div>
  );
}

/** The row's one status: what waits for the viewer says what it is. */
function StatusChip({
  facts,
  conversation,
}: {
  readonly facts: Facts;
  readonly conversation: ConversationSummary;
}): ReactElement | null {
  const { t } = useChatTranslation();
  const chip = 'inline-flex items-center gap-1.5 text-xs whitespace-nowrap';
  if (facts.offline)
    return (
      <span className={cn(chip, 'text-muted-foreground')}>
        <span className='size-2 rounded-full border-[1.5px] border-current' />
        {t('chat.list.offline')}
      </span>
    );
  // A new reply is the unread dot after the title, not a status of its own.
  const newReply = conversation.needsYou
    ? conversation.needsYou.reason === 'reply'
    : !conversation.read;
  if (facts.needsMe && !newReply)
    return (
      <span
        className={cn(
          chip,
          // The template's warning color; amber where the application defines none.
          'font-medium text-[var(--status-warning,var(--color-amber-800))] dark:text-[var(--status-warning,var(--color-amber-300))]',
        )}
        data-testid='session-status-warning'
      >
        <span className='size-2 rounded-full bg-current' />
        {conversation.needsYou
          ? t(`chat.list.${conversation.needsYou.reason}`)
          : t('chat.list.needsMe')}
      </span>
    );
  if (facts.active)
    return (
      <span className={cn(chip, 'font-medium text-primary')}>
        <span className='size-2 animate-pulse rounded-full bg-primary' />
        {t('chat.list.working')}
      </span>
    );
  return null;
}
