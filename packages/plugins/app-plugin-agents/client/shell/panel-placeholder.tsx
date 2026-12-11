/**
 * What stands in for the panel while its code downloads: the same box in the same place (docked beside the content,
 * covering it while expanded, full screen on a phone), with the title bar, a few loading rows and the composer's
 * outline, so a click on the Agent button shows the panel at once. It carries the panel's id and marker, so the
 * keyboard treats it as the panel: it takes the focus, ⌘J / Ctrl+J and Escape close it and give the focus back, and
 * on a phone Tab stays inside it, as in the panel's dialog. Eager and small, like the header button.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useEffect, useRef, type ReactElement } from 'react';
import { cn } from 'cn';

import { ACCESS_NAMESPACE } from '../../shared/access.js';
import {
  CHAT_DOCK_QUERY,
  CHAT_MOBILE_QUERY,
  readPanelWidth,
} from '../chat/panel-state.js';
import {
  CHAT_PANEL_ATTRIBUTE,
  CHAT_PANEL_ID,
  useChatPanel,
} from '../chat/provider.js';
import { Skeleton } from '../components/ui/skeleton.js';
import { useMediaQuery } from '../hooks/use-media-query.js';

export function ChatPanelPlaceholder({
  width,
}: {
  readonly width: number;
}): ReactElement | null {
  const { open, mode, closeChat } = useChatPanel();
  const mobile = useMediaQuery(CHAT_MOBILE_QUERY);
  const docks = useMediaQuery(CHAT_DOCK_QUERY, true);
  const { t } = useTranslation(ACCESS_NAMESPACE);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) ref.current?.focus();
  }, [open]);
  if (!open) return null;
  const expanded = !mobile && mode === 'expanded';
  return (
    <div
      ref={ref}
      tabIndex={-1}
      id={CHAT_PANEL_ID}
      {...{ [CHAT_PANEL_ATTRIBUTE]: '' }}
      onKeyDown={(event) => {
        // Nothing in it takes the focus: on a phone, Tab would otherwise reach the page it covers.
        if (event.key === 'Tab' && mobile) event.preventDefault();
        if (event.key !== 'Escape') return;
        event.preventDefault();
        closeChat();
      }}
      role={mobile ? 'dialog' : 'complementary'}
      aria-modal={mobile ? true : undefined}
      aria-label={t('chat.title', { defaultValue: 'Agent chat' })}
      aria-busy='true'
      data-testid='chat-panel-placeholder'
      className={cn(
        'flex min-h-0 min-w-0 flex-col overflow-hidden bg-background outline-none',
        mobile
          ? 'fixed inset-0 z-50 h-dvh'
          : expanded
            ? 'absolute inset-0 z-30'
            : docks
              ? 'relative max-w-[50vw] shrink-0 border-l'
              : 'absolute inset-y-0 right-0 z-30 max-w-[calc(100vw-3rem)] border-l shadow-xl',
      )}
      style={mobile || expanded ? undefined : { width: readPanelWidth(width) }}
    >
      <div className='flex h-10 shrink-0 items-center justify-between border-b px-4'>
        <Skeleton className='h-4 w-32' />
        <Skeleton className='h-4 w-20' />
      </div>
      <div
        role='status'
        aria-label={t('chat.loading', { defaultValue: 'Loading' })}
        className='flex min-h-0 flex-1 flex-col justify-center gap-3 px-6'
      >
        <Skeleton className='mx-auto size-8 rounded-full' />
        <Skeleton className='mx-auto h-4 w-2/5' />
        <Skeleton className='mx-auto h-3 w-3/5' />
      </div>
      <div className='shrink-0 p-3'>
        <div className='flex h-24 flex-col justify-between rounded-lg border p-3'>
          <Skeleton className='h-4 w-1/2' />
          <Skeleton className='h-6 w-24' />
        </div>
      </div>
    </div>
  );
}
