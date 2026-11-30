/**
 * The side panel's history: a search over titles and messages, the segments All / Waiting for you / Running (counted
 * over the conversations read so far), the viewer's open conversations by date (today, yesterday, this week, earlier),
 * each row with its agent, time and status dot, and at the bottom a link to the chat page, which lists every
 * conversation and the archived ones. The full-page views keep `HistoryList`.
 */
import {
  AgentAvatar,
  useAgentText,
  useConversationList,
  useFormatters,
} from '@nocobase/app-plugin-agents/client/chat';
import type { ConversationSummary } from '@nocobase/app-plugin-agents/shared/conversations';
import { SearchIcon } from 'lucide-react';
import { useEffect, useState, type ReactElement } from 'react';

import { Button } from '#components/ui/button';
import { Input } from '#components/ui/input';
import { Skeleton } from '#components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '#components/ui/tabs';
import { cn } from 'cn';

import { useChatTranslation } from './chat-i18n.js';
import { LoadError } from './chat-ui.js';
import {
  conversationStatus,
  DATE_GROUPS,
  dateGroup,
  type ConversationStatus,
} from './history-groups.js';
import { StatusDot } from './status-dot.js';

type Segment = 'all' | 'waiting' | 'running';

const SEGMENTS: readonly Segment[] = ['all', 'waiting', 'running'];

function inSegment(item: ConversationSummary, segment: Segment): boolean {
  if (segment === 'all') return true;
  return conversationStatus(item) === segment;
}

export interface PanelHistoryProps {
  readonly activeId: string | null;
  readonly onOpen: (conversationId: string) => void;
  /** Opens the chat page's list; left out when the application has none. */
  readonly onOpenList?: (() => void) | undefined;
}

export function PanelHistory({
  activeId,
  onOpen,
  onOpenList,
}: PanelHistoryProps): ReactElement {
  const { t } = useChatTranslation();
  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  const [segment, setSegment] = useState<Segment>('all');
  useEffect(() => {
    const timer = window.setTimeout(() => setQ(text.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [text]);
  const pages = useConversationList({ archived: false, ...(q ? { q } : {}) });
  const items = pages.data?.pages.flatMap((page) => page.items) ?? [];
  const count = (value: Segment) =>
    items.filter((item) => inSegment(item, value)).length;
  const shown = items.filter((item) => inSegment(item, segment));

  return (
    <div
      className='flex h-full min-h-0 flex-col'
      data-testid='chat-history'
      data-variant='panel'
    >
      <div className='flex flex-col gap-2 px-3 pt-2.5'>
        <div className='relative'>
          <SearchIcon
            className='pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground'
            aria-hidden='true'
          />
          <Input
            type='search'
            value={text}
            className='pl-8'
            placeholder={t('chat.panel.list.search')}
            aria-label={t('chat.panel.list.search')}
            onChange={(event) => setText(event.target.value)}
          />
        </div>
        <Tabs
          value={segment}
          onValueChange={(next: Segment) => setSegment(next)}
        >
          <TabsList className='w-full'>
            {SEGMENTS.map((value) => (
              <TabsTrigger
                key={value}
                value={value}
                className='flex-1 gap-1'
                data-testid={`chat-history-segment-${value}`}
              >
                {t(`chat.panel.list.${value}`)}
                {value !== 'all' && count(value) > 0 ? (
                  <span className='rounded-full bg-muted px-1.5 text-xs tabular-nums'>
                    {count(value)}
                  </span>
                ) : null}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
      <div className='min-h-0 flex-1 overflow-y-auto px-2 py-1'>
        {pages.isError && !pages.data ? (
          <div className='p-2'>
            <LoadError
              title={t('chat.history.loadFailed')}
              error={pages.error}
              onRetry={() => void pages.refetch()}
            />
          </div>
        ) : !pages.data ? (
          <div
            role='status'
            aria-label={t('chat.loading')}
            className='flex flex-col gap-2 p-2'
          >
            {[0, 1, 2, 3].map((row) => (
              <Skeleton key={row} className='h-10 w-full' />
            ))}
          </div>
        ) : shown.length === 0 ? (
          <p
            className='px-2 py-3 text-sm text-muted-foreground'
            data-testid='chat-history-empty'
          >
            {q || segment !== 'all'
              ? t('chat.panel.list.noMatch')
              : t('chat.panel.list.empty')}
          </p>
        ) : (
          DATE_GROUPS.map((group) => {
            const rows = shown.filter(
              (item) => dateGroup(item.lastMessageAt) === group,
            );
            if (!rows.length) return null;
            const heading = t(`chat.panel.list.${group}`);
            return (
              <section key={group} data-history-group={group}>
                <h3 className='px-2 pt-2.5 pb-1 text-xs font-medium text-muted-foreground'>
                  {heading}
                </h3>
                <ul className='flex flex-col' aria-label={heading}>
                  {rows.map((item) => (
                    <HistoryRow
                      key={item.id}
                      item={item}
                      active={item.id === activeId}
                      onOpen={() => onOpen(item.id)}
                    />
                  ))}
                </ul>
              </section>
            );
          })
        )}
        {pages.hasNextPage ? (
          <div className='flex justify-center py-2'>
            <Button
              variant='outline'
              size='sm'
              disabled={pages.isFetchingNextPage}
              onClick={() => void pages.fetchNextPage()}
            >
              {t('chat.history.more')}
            </Button>
          </div>
        ) : null}
        {onOpenList ? (
          <div className='px-2 pt-2 pb-4'>
            <Button
              variant='link'
              size='sm'
              className='h-auto px-0'
              onClick={onOpenList}
              data-testid='chat-history-page-link'
            >
              {t('chat.panel.list.onPage')}
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function HistoryRow({
  item,
  active,
  onOpen,
}: {
  readonly item: ConversationSummary;
  readonly active: boolean;
  readonly onOpen: () => void;
}): ReactElement {
  const { t } = useChatTranslation();
  const format = useFormatters();
  const agentText = useAgentText();
  const title = item.title?.trim() ? item.title : t('chat.untitled');
  const agent = agentText.name(item.agent) ?? t('chat.agentGone');
  const status: ConversationStatus = conversationStatus(item);
  return (
    <li data-conversation={item.id}>
      <button
        type='button'
        className={cn(
          'flex w-full min-w-0 items-start gap-2.5 rounded-md px-2 py-2 text-left hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
          active && 'bg-muted',
        )}
        aria-current={active ? 'true' : undefined}
        onClick={onOpen}
      >
        <AgentAvatar name={agent} size='sm' className='mt-0.5' />
        <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
          <span className='flex min-w-0 items-center gap-2'>
            <span
              className={cn(
                'min-w-0 flex-1 truncate text-sm',
                item.read ? 'font-medium' : 'font-semibold',
              )}
              title={title}
            >
              {title}
            </span>
            <time
              className='shrink-0 text-xs text-muted-foreground'
              dateTime={item.lastMessageAt}
            >
              {format.relative(item.lastMessageAt)}
            </time>
          </span>
          <span className='flex min-w-0 items-center gap-2 text-xs text-muted-foreground'>
            <span className='min-w-0 flex-1 truncate'>{agent}</span>
            <StatusDot status={status} />
            {!item.read && !status ? (
              <span
                className='size-2 shrink-0 rounded-full bg-primary'
                role='img'
                aria-label={t('chat.history.unread')}
              />
            ) : null}
          </span>
        </span>
      </button>
    </li>
  );
}
