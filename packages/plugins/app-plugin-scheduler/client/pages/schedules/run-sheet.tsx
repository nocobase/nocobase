/**
 * One run in a side drawer: its status and trigger, the timeline from the planned time to how it ended (coloured by
 * that end), the redacted reason, and what the job returned as indented JSON with a copy button. A failed or
 * interrupted run of a task that allows manual runs can be run again from here.
 */
import { useLocale } from '@nocobase/i18n/client';
import { cn } from 'cn';
import type { ReactElement } from 'react';

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '../../components/ui/sheet.js';
import type { OccurrenceView, ScheduleView } from '../../lib/api.js';
import { formatFullTime } from '../../lib/format.js';
import { useSchedulerTranslation } from '../../lib/i18n.js';
import { canRetry, runTime } from '../../lib/schedule-state.js';
import type { OccurrenceStatus } from '../../../shared/types.js';
import { durationOf, reasonText, summaryJson } from './occurrence-text.js';
import { CopyButton, StatusTag, TriggerTag } from './parts.js';
import { RetryButton } from './schedule-actions.js';

export interface OpenRun {
  readonly occurrence: OccurrenceView;
  readonly schedule?: ScheduleView;
}

type StepTone = 'success' | 'danger' | 'warning' | 'pending';

const STEP_TONES: Readonly<Record<StepTone, string>> = {
  success: 'bg-emerald-600',
  danger: 'bg-destructive',
  warning: 'bg-amber-500',
  pending: 'bg-muted-foreground/30',
};

/** How a run ended, as its last step reads and is coloured. */
function endOf(status: OccurrenceStatus): {
  readonly key: string;
  readonly tone: StepTone;
} {
  switch (status) {
    case 'succeeded':
      return { key: 'succeeded', tone: 'success' };
    case 'failed':
    case 'timed_out':
      return { key: 'failed', tone: 'danger' };
    case 'skipped':
      return { key: 'skipped', tone: 'warning' };
    case 'interrupted':
    case 'cancelled':
      return { key: 'interrupted', tone: 'warning' };
    case 'pending':
    case 'running':
    case 'waiting':
      return { key: 'unfinished', tone: 'pending' };
    default:
      return { key: 'finished', tone: 'success' };
  }
}

export function RunSheet({
  run,
  canManage,
  now,
  onClose,
  onRetried,
}: {
  readonly run: OpenRun | undefined;
  readonly canManage: boolean;
  readonly now: number;
  readonly onClose: () => void;
  readonly onRetried: () => void;
}): ReactElement {
  return (
    <Sheet
      open={run !== undefined}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent className='w-full overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-xl'>
        {run ? (
          <RunContent
            run={run}
            canManage={canManage}
            now={now}
            onRetried={onRetried}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function RunContent({
  run,
  canManage,
  now,
  onRetried,
}: {
  readonly run: OpenRun;
  readonly canManage: boolean;
  readonly now: number;
  readonly onRetried: () => void;
}): ReactElement {
  const { t } = useSchedulerTranslation();
  const { locale } = useLocale();
  const { occurrence, schedule } = run;
  // The run is kept as it was when opened; the task loads again when the language changes, so its title comes first.
  const title =
    schedule?.title ?? occurrence.scheduleTitle ?? occurrence.scheduleId;
  const at = (iso: string | undefined) =>
    formatFullTime(iso, locale) ?? t('page.none');
  const reason = reasonText(t, occurrence.reason);
  const summary = summaryJson(occurrence.resultSummary);
  const end = endOf(occurrence.status);
  const started =
    occurrence.status !== 'pending' && occurrence.status !== 'skipped';
  const steps: readonly {
    readonly key: string;
    readonly label: string;
    readonly time: string;
    readonly tone: StepTone;
  }[] = [
    {
      key: 'planned',
      label: t('run.planned'),
      time: at(runTime(occurrence)),
      tone: 'success',
    },
    ...(started
      ? [
          {
            key: 'started',
            label: t('run.started'),
            time: at(occurrence.startedAt),
            tone: 'success' as const,
          },
        ]
      : []),
    {
      key: 'end',
      label: t(`run.end.${end.key}`),
      time:
        end.tone === 'pending'
          ? t('run.notYet')
          : at(occurrence.finishedAt ?? occurrence.startedAt),
      tone: end.tone,
    },
  ];
  const duration = durationOf(occurrence, now, locale);
  return (
    <>
      <SheetHeader className='border-b pr-12 pl-6'>
        <SheetTitle>{title}</SheetTitle>
        <SheetDescription className='font-mono'>
          {occurrence.id}
        </SheetDescription>
      </SheetHeader>
      <div className='space-y-5 px-6 pb-6'>
        <div className='flex flex-wrap items-center gap-2'>
          <StatusTag status={occurrence.status} />
          <TriggerTag occurrence={occurrence} />
          {duration ? (
            <span className='ml-auto font-mono text-xs text-muted-foreground'>
              {t('run.duration', { duration })}
            </span>
          ) : null}
        </div>
        <section>
          <h3 className='sr-only'>{t('run.timeline')}</h3>
          <ol>
            {steps.map((step, position) => (
              <li key={step.key} className='relative pb-4 pl-5 last:pb-0'>
                {/* The dot starts at the text edge of the sheet; the line joins this dot's center to the next one's. */}
                {position < steps.length - 1 ? (
                  <span
                    aria-hidden
                    className='absolute top-2.75 left-1.25 h-full w-px -translate-x-1/2 bg-border'
                  />
                ) : null}
                <span
                  aria-hidden
                  className={cn(
                    'absolute top-1.5 left-0 size-2.5 rounded-full',
                    STEP_TONES[step.tone],
                  )}
                />
                <div className='text-sm font-medium'>{step.label}</div>
                <div className='font-mono text-xs text-muted-foreground'>
                  {step.time}
                </div>
              </li>
            ))}
          </ol>
        </section>
        {reason ? (
          <div
            className={cn(
              'rounded-lg border p-3 text-sm',
              end.tone === 'danger'
                ? 'border-destructive/30 bg-destructive/5'
                : 'border-amber-500/30 bg-amber-500/5',
            )}
          >
            <div className='mb-1 font-medium'>{t('run.reason')}</div>
            <p className='[overflow-wrap:anywhere]'>{reason}</p>
          </div>
        ) : null}
        <section>
          <div className='mb-1.5 flex items-center justify-between gap-2'>
            <h3 className='text-xs text-muted-foreground'>
              {t('run.summary')}
            </h3>
            {summary ? (
              <CopyButton text={summary} label={t('run.copyJson')} />
            ) : null}
          </div>
          <pre className='max-h-80 overflow-auto rounded-lg border bg-muted/40 p-3 font-mono text-xs'>
            {summary ?? t('run.noSummary')}
          </pre>
        </section>
        {occurrence.executionCount > 1 ? (
          <p className='text-xs text-muted-foreground'>
            {t('run.executions', { count: occurrence.executionCount })}
          </p>
        ) : null}
      </div>
      {canRetry(occurrence, schedule, canManage) ? (
        <SheetFooter className='border-t px-6'>
          <RetryButton
            occurrence={occurrence}
            title={title}
            onDone={onRetried}
            primary
          />
        </SheetFooter>
      ) : null}
    </>
  );
}
