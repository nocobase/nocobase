/**
 * What stands in for the panel while its code downloads: the same box in the same place (docked beside the content,
 * covering it while expanded, full screen on a phone), with the title bar, a few loading rows and the composer's
 * outline, so a click on the Agent button shows the panel at once. It takes the focus and closes on Escape, as the
 * panel does. Eager and small, like the header button.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useEffect, useRef, type ReactElement } from 'react';
import { cn } from 'cn';

import { ACCESS_NAMESPACE } from '../../shared/access.js';
import { CHAT_MOBILE_QUERY } from '../chat/panel-state.js';
import { useChatPanel } from '../chat/provider.js';
import { Skeleton } from '../components/ui/skeleton.js';
import { useMediaQuery } from '../hooks/use-media-query.js';

export function ChatPanelPlaceholder({
  width,
}: {
  readonly width: number;
}): ReactElement | null {
  const { open, mode, closeChat } = useChatPanel();
  const mobile = useMediaQuery(CHAT_MOBILE_QUERY);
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
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        closeChat();
      }}
      role={mobile ? 'dialog' : 'complementary'}
      aria-label={t('chat.title', { defaultValue: 'Agent chat' })}
      aria-busy='true'
      data-testid='chat-panel-placeholder'
      className={cn(
        'flex min-h-0 min-w-0 flex-col overflow-hidden bg-background outline-none',
        mobile
          ? 'fixed inset-0 z-50 h-dvh'
          : expanded
            ? 'absolute inset-0 z-30'
            : 'relative max-w-[50vw] shrink-0 border-l',
      )}
      style={mobile || expanded ? undefined : { width }}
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
