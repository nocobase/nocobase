import { useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import { AlertCircleIcon, Inbox } from 'lucide-react';
import { useRef, useState, type ReactElement } from 'react';
import { useMatch, useNavigate } from 'react-router';

import type { InboxItem } from '../api.js';
import { useInboxUnreadCount } from '../inbox/index.js';
import { usePendingTotal } from './inbox-badge.js';
import { Button } from './ui/button.js';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover.js';
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip.js';
import { cn } from 'cn';

/** Where the button and its popover send the viewer: the inbox page, at `path`. */
export interface InboxButtonOptions {
  readonly path: string;
}

// Outside `inboxKeys.all`: refreshing the inbox must not touch it.
const POPOVER_BODY_KEY = ['notificationInApp', 'popoverBody'] as const;

/** The header's inbox button: a popover with the latest messages, "Mark all read" and a link to the inbox page. */
export function InboxButton({ path }: InboxButtonOptions): ReactElement {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);
  // The popover's contents are a download of their own, since every page shows the button. Pointing at or focusing the
  // button starts it, so they are usually there when it opens.
  const [wanted, setWanted] = useState(false);
  const body = useQuery({
    queryKey: POPOVER_BODY_KEY,
    queryFn: async () =>
      (await import('./inbox-popover-body.js')).InboxPopoverBody,
    enabled: wanted || open,
    retry: false,
    staleTime: Infinity,
  });
  const Body = body.data;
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
                  onPointerEnter={() => setWanted(true)}
                  onFocus={() => setWanted(true)}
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
        {!open ? null : Body ? (
          <Body
            pending={pending}
            unread={unread}
            locale={i18n.language}
            onOpenItem={openItem}
            pendingUrl={pageUrl({ view: 'todo' })}
            pageUrl={pageUrl()}
            onLeave={() => setOpen(false)}
          />
        ) : body.isError && !body.isFetching ? (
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
            <Button
              variant='outline'
              size='sm'
              onClick={() => void body.refetch()}
            >
              {t('inbox.retry', { defaultValue: 'Retry' })}
            </Button>
          </div>
        ) : (
          <p
            role='status'
            className='px-3 py-6 text-center text-muted-foreground'
          >
            {t('common.loading')}
          </p>
        )}
      </PopoverContent>
    </Popover>
  );
}
