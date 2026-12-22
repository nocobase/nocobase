import { useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { AlertCircleIcon, CheckCheckIcon, Inbox } from 'lucide-react';
import { useRef, useState, type ReactElement } from 'react';
import { Link, useMatch, useNavigate } from 'react-router';

import type { InboxItem } from '../api.js';
import {
  useInboxActions,
  useInboxItems,
  useInboxUnreadCount,
} from '../inbox/index.js';
import { relativeTime } from '../inbox-page/model.js';
import { usePendingTotal } from './inbox-badge.js';
import { Button } from './ui/button.js';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover.js';
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip.js';
import { cn } from 'cn';

/** How many recent messages the header popover lists. */
const RECENT_COUNT = 6;

/** Where the button and its popover send the viewer: the inbox page, at `path`. */
export interface InboxButtonOptions {
  readonly path: string;
}

/** The header's inbox button: a popover with the latest messages, "Mark all read" and a link to the inbox page. */
export function InboxButton({ path }: InboxButtonOptions): ReactElement {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const onInboxPage = useMatch(path) !== null;
  const pending = usePendingTotal();
  const unread = useInboxUnreadCount().data ?? 0;
  const label =
    pending > 0
      ? t('inboxButton.pending', { count: pending })
      : unread > 0
        ? t('inboxButton.unread', { count: unread })
        : t('inboxButton.title');
  const pageUrl = (params?: Record<string, string>): string =>
    params ? `${path}?${new URLSearchParams(params).toString()}` : path;
  const openItem = (item: InboxItem): void => {
    setOpen(false);
    void navigate(pageUrl({ item: item.id }));
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip disabled={open}>
        <TooltipTrigger
          render={
            <PopoverTrigger
              render={
                <Button
                  variant='outline'
                  size='icon'
                  // Open, it takes the primary border over the outline button's expanded grey, as the Agent panel's
                  // button does; on the inbox page, the tint the system settings button has on its own page.
                  className={cn(
                    'size-10 rounded-xl border-border bg-background/60 text-foreground',
                    (open || onInboxPage) &&
                      'border-primary/40 dark:border-primary/50',
                    onInboxPage &&
                      'bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary aria-expanded:bg-primary/10 aria-expanded:text-primary',
                  )}
                  aria-current={onInboxPage ? 'page' : undefined}
                  aria-label={label}
                  data-testid='inbox-header-button'
                />
              }
            />
          }
        >
          <Inbox />
        </TooltipTrigger>
        <TooltipContent side='bottom'>{label}</TooltipContent>
      </Tooltip>
      <PopoverContent
        ref={popupRef}
        // A pointer opens it without a focus frame on its first control; the keyboard goes straight to that control.
        initialFocus={(type) => (type === 'keyboard' ? true : popupRef.current)}
        align='end'
        className='max-h-(--available-height) w-[min(22rem,calc(100vw-1rem))] gap-0 p-0'
        aria-label={t('inboxButton.title')}
      >
        {open ? (
          <InboxPopoverBody
            pending={pending}
            unread={unread}
            locale={i18n.language}
            onOpenItem={openItem}
            pendingUrl={pageUrl({ view: 'todo' })}
            pageUrl={pageUrl()}
            onLeave={() => setOpen(false)}
          />
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

function InboxPopoverBody({
  pending,
  unread,
  locale,
  onOpenItem,
  pendingUrl,
  pageUrl,
  onLeave,
}: {
  readonly pending: number;
  readonly unread: number;
  readonly locale: string;
  readonly onOpenItem: (item: InboxItem) => void;
  readonly pendingUrl: string;
  readonly pageUrl: string;
  readonly onLeave: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const toaster = useToaster();
  const items = useInboxItems(RECENT_COUNT);
  const actions = useInboxActions();
  const recent = items.data?.pages[0]?.data ?? [];
  const openItem = (item: InboxItem): void => {
    // The inbox page marks what its address names once this settles without having marked it, and reports a failure.
    if (!item.readAt) void actions.mark(item.id, 'read').catch(() => undefined);
    onOpenItem(item);
  };
  return (
    <div className='flex min-h-0 flex-col' data-testid='inbox-header-popover'>
      <div className='flex items-center justify-between gap-2 border-b px-3 py-2'>
        <span className='font-medium'>{t('inboxButton.title')}</span>
        <Button
          variant='ghost'
          size='sm'
          className='h-7 px-2 text-xs font-normal text-muted-foreground hover:text-foreground'
          disabled={unread === 0 || actions.pending}
          onClick={() =>
            // The hook restores the read state when the request fails; the viewer is told here.
            void actions.readAll().catch(() =>
              toaster.show({
                type: 'error',
                title: t('inbox.readAllFailed', {
                  defaultValue:
                    "Couldn't mark everything as read. Try again later.",
                }),
              }),
            )
          }
        >
          <CheckCheckIcon data-icon='inline-start' />
          {t('inbox.readAll')}
        </Button>
      </div>
      {pending > 0 ? (
        <Link
          to={pendingUrl}
          onClick={onLeave}
          className='flex items-center justify-between gap-2 border-b bg-primary/10 px-3 py-2 text-primary hover:bg-primary/15'
        >
          <span>{t('inbox.views.todo')}</span>
          <span className='rounded-full bg-primary px-1.5 text-xs font-medium text-primary-foreground tabular-nums'>
            {pending}
          </span>
        </Link>
      ) : null}
      <div
        className='min-h-0 overflow-y-auto'
        aria-label={t('inboxButton.recent')}
      >
        {items.isPending ? (
          <p className='px-3 py-6 text-center text-muted-foreground'>
            {t('common.loading')}
          </p>
        ) : items.isError ? (
          <div
            role='alert'
            className='flex flex-col items-center gap-2 px-3 py-6 text-center'
          >
            <AlertCircleIcon
              aria-hidden='true'
              className='size-5 text-destructive'
            />
            <p className='font-medium'>
              {t('inbox.loadFailed', {
                defaultValue: 'Unable to load the inbox',
              })}
            </p>
            <p className='text-xs text-muted-foreground'>
              {t('inbox.loadFailedDescription', {
                defaultValue: 'Check your connection and try again.',
              })}
            </p>
            <Button
              variant='outline'
              size='sm'
              disabled={items.isFetching}
              onClick={() => void items.refetch()}
            >
              {t('inbox.retry', { defaultValue: 'Retry' })}
            </Button>
          </div>
        ) : recent.length === 0 ? (
          <p className='px-3 py-6 text-center text-muted-foreground'>
            {t('inboxButton.empty')}
          </p>
        ) : (
          <ul className='divide-y'>
            {recent.map((item) => (
              <li key={item.id}>
                <button
                  type='button'
                  className='flex w-full items-start gap-2 px-3 py-2 text-left hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none'
                  onClick={() => openItem(item)}
                >
                  <span
                    aria-hidden
                    className={cn(
                      'mt-1.5 size-2 shrink-0 rounded-full',
                      item.readAt ? 'bg-transparent' : 'bg-primary',
                    )}
                  />
                  <span className='min-w-0 flex-1'>
                    <span
                      className={cn(
                        'block truncate',
                        item.readAt ? 'text-muted-foreground' : 'font-medium',
                      )}
                    >
                      {item.title}
                    </span>
                    <span className='block text-xs text-muted-foreground'>
                      {relativeTime(item.createdAt, locale)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Link
        to={pageUrl}
        onClick={onLeave}
        className='border-t px-3 py-2 text-center text-primary hover:bg-muted/60'
      >
        {t('inboxButton.viewAll')}
      </Link>
    </div>
  );
}
