/** Small pieces the views share: badges for states, types and triggers, inline code, facts, cards and filters. */
import { copyText, type ListPlaceholderDensity } from '@nocobase/app-client';
import { cn } from 'cn';
import { CheckIcon, CopyIcon, XIcon } from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';

import { ListFeedback } from '../../components/list-feedback.js';
import { StatusBadge } from '../../components/status-badge.js';
import { Button } from '../../components/ui/button.js';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs.js';
import type {
  OccurrenceStatus,
  OccurrenceView,
  ScheduleView,
  ScheduleVisibility,
} from '../../lib/api.js';
import { useSchedulerTranslation } from '../../lib/i18n.js';
import { statusTone } from '../../lib/schedule-state.js';

export function StatusTag({
  status,
}: {
  readonly status: OccurrenceStatus;
}): ReactElement {
  const { t } = useSchedulerTranslation();
  return (
    <StatusBadge tone={statusTone(status)} dot>
      {t(`status.${status}`)}
    </StatusBadge>
  );
}

export function VisibilityTag({
  visibility,
}: {
  readonly visibility: ScheduleVisibility;
}): ReactElement {
  const { t } = useSchedulerTranslation();
  return (
    <StatusBadge tone={visibility === 'business' ? 'business' : 'muted'}>
      {t(`visibility.${visibility}`)}
    </StatusBadge>
  );
}

/** Scheduled or Manual; a manual run names the user who started it. */
export function TriggerTag({
  occurrence,
}: {
  readonly occurrence: Pick<
    OccurrenceView,
    'triggerType' | 'triggeredByUserId'
  >;
}): ReactElement {
  const { t } = useSchedulerTranslation();
  if (occurrence.triggerType !== 'manual')
    return <StatusBadge tone='muted'>{t('trigger.scheduled')}</StatusBadge>;
  return (
    <StatusBadge tone='info'>
      {occurrence.triggeredByUserId
        ? t('trigger.manualBy', { user: occurrence.triggeredByUserId })
        : t('trigger.manual')}
    </StatusBadge>
  );
}

/** Enabled, Paused or Removed from code. */
export function ScheduleStatusTag({
  schedule,
}: {
  readonly schedule: ScheduleView;
}): ReactElement {
  const { t } = useSchedulerTranslation();
  const status = schedule.scheduleStatus;
  return (
    <StatusBadge
      tone={status === 'active' ? 'success' : 'muted'}
      dot={status === 'active'}
    >
      {t(`scheduleStatus.${status}`)}
    </StatusBadge>
  );
}

export function Code({
  children,
  className,
}: {
  readonly children: ReactNode;
  readonly className?: string;
}): ReactElement {
  return (
    <code
      className={cn(
        'rounded bg-muted px-1 py-0.5 font-mono text-xs [overflow-wrap:anywhere] text-muted-foreground',
        className,
      )}
    >
      {children}
    </code>
  );
}

/**
 * A translated sentence whose `backticked` parts render as inline code and `**starred**` parts as strong text, so the
 * locale files can mark configuration names without markup.
 */
export function Rich({ text }: { readonly text: string }): ReactElement {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/u);
  return (
    <>
      {parts.map((part, index) => {
        if (part.startsWith('`') && part.endsWith('`') && part.length > 1)
          // eslint-disable-next-line react/no-array-index-key -- the parts of one fixed sentence never reorder
          return <Code key={index}>{part.slice(1, -1)}</Code>;
        if (part.startsWith('**') && part.endsWith('**') && part.length > 3)
          return (
            // eslint-disable-next-line react/no-array-index-key -- the parts of one fixed sentence never reorder
            <strong key={index} className='font-medium text-foreground'>
              {part.slice(2, -2)}
            </strong>
          );
        return part;
      })}
    </>
  );
}

/** A bordered panel with a title row and an optional badge or note on its right. */
export function Card({
  title,
  aside,
  children,
  className,
}: {
  readonly title?: ReactNode;
  readonly aside?: ReactNode;
  readonly children: ReactNode;
  readonly className?: string;
}): ReactElement {
  return (
    <section className={cn('rounded-xl border bg-card p-4', className)}>
      {title || aside ? (
        <div className='mb-3 flex flex-wrap items-center justify-between gap-2'>
          {title ? <h3 className='text-sm font-semibold'>{title}</h3> : null}
          {aside ? (
            <div className='text-xs text-muted-foreground'>{aside}</div>
          ) : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

/** A grid of labelled facts, three across on a wide screen. */
export function Facts({
  items,
}: {
  readonly items: readonly {
    readonly key: string;
    readonly label: ReactNode;
    readonly value: ReactNode;
    readonly mono?: boolean;
  }[];
}): ReactElement {
  return (
    <dl className='grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3'>
      {items.map((item) => (
        <div key={item.key} className='min-w-0'>
          <dt className='text-xs text-muted-foreground'>{item.label}</dt>
          <dd
            className={cn(
              'mt-0.5 text-sm [overflow-wrap:anywhere]',
              item.mono && 'font-mono text-[13px]',
            )}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function LoadError({
  title,
  error,
  onRetry,
  retrying,
  density,
  keepsRows,
}: {
  readonly title: string;
  readonly error: unknown;
  readonly onRetry: () => void;
  readonly retrying?: boolean;
  readonly density?: ListPlaceholderDensity;
  /** Rows read before are still shown below. */
  readonly keepsRows?: boolean;
}): ReactElement | null {
  const { t } = useSchedulerTranslation();
  return (
    <ListFeedback
      error={error}
      errorTitle={title}
      retryLabel={t('page.retry')}
      onRetry={onRetry}
      retrying={retrying}
      density={density}
      keepsRows={keepsRows}
    />
  );
}

/** Copies `text` and says so for a moment. */
export function CopyButton({
  text,
  label,
}: {
  readonly text: string;
  readonly label: string;
}): ReactElement {
  const { t } = useSchedulerTranslation();
  const [copied, setCopied] = useState(false);
  return (
    <Button
      size='sm'
      variant='ghost'
      onClick={() => {
        void copyText(text).then((done) => {
          if (!done) return;
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        });
      }}
    >
      {copied ? <CheckIcon /> : <CopyIcon />}
      {copied ? t('page.copied') : label}
    </Button>
  );
}

/** A list's filter as gray segments, the chosen one on white, scrolling sideways on a narrow screen. */
export function Segments<Value extends string>({
  label,
  options,
  value,
  onChange,
}: {
  readonly label: string;
  readonly options: readonly {
    readonly value: Value;
    readonly label: string;
    readonly count?: number;
  }[];
  readonly value: Value;
  readonly onChange: (value: Value) => void;
}): ReactElement {
  return (
    <Tabs
      className='min-w-0 max-w-full'
      value={value}
      onValueChange={(next) => onChange(next as Value)}
    >
      <div className='max-w-full overflow-x-auto'>
        <TabsList aria-label={label}>
          {options.map((option) => (
            <TabsTrigger
              className='flex-none px-2.5'
              key={option.value}
              value={option.value}
            >
              {option.label}
              {option.count === undefined ? null : (
                <span className='text-xs text-muted-foreground tabular-nums'>
                  {option.count}
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
    </Tabs>
  );
}

/** Ends a filter bar while any filter or search differs from its default, and returns them all to it. */
export function ResetButton({
  onClick,
}: {
  readonly onClick: () => void;
}): ReactElement {
  const { t } = useSchedulerTranslation();
  return (
    <Button variant='ghost' onClick={onClick}>
      {t('page.reset')}
      <XIcon data-icon='inline-end' aria-hidden='true' />
    </Button>
  );
}
