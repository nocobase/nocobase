import { useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { AlertCircleIcon, CheckIcon, Inbox, Settings2Icon } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { Link, useNavigate } from 'react-router';

import type { InboxItem } from '../api.js';
import {
  useInboxActions,
  useInboxItems,
  useInboxUnreadCount,
} from '../inbox/index.js';
import { relativeTime } from '../inbox-page/model.js';
import { useNotificationPreferencesPath } from '../inbox-page/preferences.js';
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

/**
 * The header's inbox button: a popover with the latest messages, each with a one-line summary and, while unread, a
 * button that marks it read; "Mark all read"; and links to the inbox page and to the viewer's notification preferences.
 */
export function InboxButton({ path }: InboxButtonOptions): ReactElement {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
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
                  className='size-10 rounded-xl border-border bg-background/60 text-foreground'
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
        align='end'
        className='w-[min(22rem,calc(100vw-1rem))] gap-0 p-0'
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
  const preferencesPath = useNotificationPreferencesPath();
  const recent = items.data?.pages[0]?.data ?? [];
  // The hooks restore the read state when a request fails; the viewer is told here.
  const failed = (title: string) => (): void =>
    void toaster.show({ type: 'error', title });
  return (
    <div className='flex flex-col' data-testid='inbox-header-popover'>
      <div className='flex items-center justify-between gap-2 border-b px-3 py-2'>
        <span className='font-medium'>{t('inboxButton.title')}</span>
        <Button
          variant='ghost'
          size='sm'
          disabled={unread === 0 || actions.pending}
          onClick={() =>
            void actions.readAll().catch(
              failed(
                t('inbox.readAllFailed', {
                  defaultValue:
                    "Couldn't mark everything as read. Try again later.",
                }),
              ),
            )
          }
        >
          {t('inbox.readAll')}
        </Button>
      </div>
      {pending > 0 ? (
        <Link
          to={pendingUrl}
          onClick={onLeave}
          className='flex items-center justify-between gap-2 border-b bg-amber-50 px-3 py-2 text-amber-900 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-200'
        >
          <span>{t('inbox.views.todo')}</span>
          <span className='rounded-full bg-amber-500 px-1.5 text-xs font-medium text-white tabular-nums'>
            {pending}
          </span>
        </Link>
      ) : null}
      <div
        className='max-h-80 overflow-y-auto'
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
              <li key={item.id} className='group/item relative'>
                <button
                  type='button'
                  className={cn(
                    'flex w-full items-start gap-2 px-3 py-2 text-left hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none',
                    item.readAt ? undefined : 'pr-11',
                  )}
                  onClick={() => onOpenItem(item)}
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
                    {item.body.trim() ? (
                      <span
                        className='line-clamp-1 text-xs text-muted-foreground'
                        data-slot='inbox-popover-summary'
                      >
                        {item.body}
                      </span>
                    ) : null}
                    <span className='block text-xs text-muted-foreground'>
                      {relativeTime(item.createdAt, locale)}
                    </span>
                  </span>
                </button>
                {item.readAt ? null : (
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <Button
                          variant='ghost'
                          size='icon-sm'
                          className='absolute top-2 right-2 pointer-fine:opacity-0 pointer-fine:group-hover/item:opacity-100 pointer-fine:group-focus-within/item:opacity-100'
                          aria-label={t('inbox.actions.read', {
                            defaultValue: 'Mark as read',
                          })}
                          disabled={actions.pending}
                          onClick={() =>
                            void actions.mark(item.id, 'read').catch(
                              failed(
                                t('inbox.requestFailed', {
                                  defaultValue:
                                    'The request failed. Try again.',
                                }),
                              ),
                            )
                          }
                        />
                      }
                    >
                      <CheckIcon />
                    </TooltipTrigger>
                    <TooltipContent side='left'>
                      {t('inbox.actions.read', {
                        defaultValue: 'Mark as read',
                      })}
                    </TooltipContent>
                  </Tooltip>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className='flex items-center justify-between gap-2 border-t px-1 py-1'>
        <Link
          to={pageUrl}
          onClick={onLeave}
          className='rounded-md px-2 py-1.5 font-medium text-primary hover:bg-muted/60'
        >
          {t('inboxButton.viewAll')}
        </Link>
        {preferencesPath ? (
          <Link
            to={preferencesPath}
            onClick={onLeave}
            className='inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-muted-foreground hover:bg-muted/60 hover:text-foreground [&_svg]:size-4'
          >
            <Settings2Icon aria-hidden='true' />
            {t('inbox.preferences', {
              defaultValue: 'Notification preferences',
            })}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
