import { useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import { AlertCircleIcon, CheckCheckIcon } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link } from 'react-router';

import type { InboxItem } from '../api.js';
import { useInboxActions, useInboxItems } from '../inbox/index.js';
import { relativeTime } from '../inbox-page/model.js';
import { Button } from './ui/button.js';

/** How many recent messages the header popover lists. */
const RECENT_COUNT = 6;

/** What the header's inbox popover shows, downloaded when it first opens (`inbox-button.tsx`). */
export function InboxPopoverBody({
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
