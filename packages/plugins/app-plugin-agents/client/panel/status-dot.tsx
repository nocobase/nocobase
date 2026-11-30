/**
 * A conversation's status as the panel shows it: a dot (amber when it waits for its owner, pulsing in the accent while
 * an agent works, red when the last turn failed) and, where there is room, a small tag with the same words.
 */
import type { ReactElement } from 'react';
import { cn } from 'cn';

import { useChatTranslation } from './chat-i18n.js';
import type { ConversationStatus } from './history-groups.js';

const DOT: Readonly<Record<Exclude<ConversationStatus, null>, string>> = {
  waiting: 'bg-[var(--status-warning,oklch(0.75_0.15_75))]',
  running: 'bg-primary',
  failed: 'bg-destructive',
};

const TAG: Readonly<Record<Exclude<ConversationStatus, null>, string>> = {
  waiting:
    'bg-[var(--status-warning-background,var(--muted))] text-[var(--status-warning,var(--foreground))]',
  running: 'bg-primary/10 text-primary dark:bg-primary/20',
  failed: 'bg-destructive/10 text-destructive dark:bg-destructive/20',
};

export function StatusDot({
  status,
  className,
}: {
  readonly status: ConversationStatus;
  readonly className?: string;
}): ReactElement | null {
  const { t } = useChatTranslation();
  if (!status) return null;
  return (
    <span
      role='img'
      aria-label={t(`chat.panel.status.${status}`)}
      title={t(`chat.panel.status.${status}`)}
      data-status={status}
      className={cn('relative inline-flex size-2 shrink-0', className)}
    >
      {status === 'running' ? (
        <span className='absolute inline-flex size-full animate-ping rounded-full bg-primary/60 motion-reduce:animate-none' />
      ) : null}
      <span
        className={cn('relative inline-flex size-2 rounded-full', DOT[status])}
      />
    </span>
  );
}

export function StatusTag({
  status,
}: {
  readonly status: ConversationStatus;
}): ReactElement | null {
  const { t } = useChatTranslation();
  if (!status) return null;
  return (
    <span
      className={cn(
        'inline-flex h-5 shrink-0 items-center rounded-full px-2 text-xs font-medium whitespace-nowrap',
        TAG[status],
      )}
    >
      {t(`chat.panel.status.${status}`)}
    </span>
  );
}
