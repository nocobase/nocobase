/**
 * A list of runs, newest planned time first, with “Load more” for the next page by cursor. A row opens the run's
 * drawer; a failed or interrupted run of a task that allows manual runs offers Retry to who may manage tasks.
 * `showTask` adds the task column for the history of every task.
 */
import { useLocale } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import { Button } from '../../components/ui/button.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table.js';
import type { OccurrenceView, ScheduleView } from '../../lib/api.js';
import { formatFullTime, formatTime } from '../../lib/format.js';
import { useSchedulerTranslation } from '../../lib/i18n.js';
import { canRetry, runTime } from '../../lib/schedule-state.js';
import { durationOf, reasonText, summaryPreview } from './occurrence-text.js';
import { StatusTag, TriggerTag } from './parts.js';
import { RetryButton } from './schedule-actions.js';

export interface OccurrenceListProps {
  readonly items: readonly OccurrenceView[];
  readonly loading: boolean;
  readonly hasMore: boolean;
  readonly onMore: () => void;
  readonly onOpen: (occurrence: OccurrenceView) => void;
  readonly now: number;
  readonly emptyText: string;
  readonly canManage: boolean;
  /** The task a run belongs to, for its title and whether it may be retried. */
  readonly scheduleOf: (occurrence: OccurrenceView) => ScheduleView | undefined;
  /** Called after a retry was accepted, so the lists reload. */
  readonly onRetried: () => void;
  readonly showTask?: boolean;
}

export function OccurrenceList({
  items,
  loading,
  hasMore,
  onMore,
  onOpen,
  now,
  emptyText,
  canManage,
  scheduleOf,
  onRetried,
  showTask = false,
}: OccurrenceListProps): ReactElement {
  const { t } = useSchedulerTranslation();
  const { locale } = useLocale();
  return (
    <div className='space-y-3'>
      <div className='overflow-hidden rounded-xl border'>
        <Table>
          <TableHeader>
            <TableRow className='bg-muted/40 hover:bg-muted/40'>
              <TableHead>{t('runs.columns.time')}</TableHead>
              {showTask ? (
                <TableHead>{t('runs.columns.task')}</TableHead>
              ) : null}
              <TableHead>{t('runs.columns.trigger')}</TableHead>
              <TableHead>{t('runs.columns.status')}</TableHead>
              <TableHead>{t('runs.columns.duration')}</TableHead>
              {showTask ? null : (
                <TableHead>{t('runs.columns.summary')}</TableHead>
              )}
              <TableHead className='text-right'>
                {t('runs.columns.actions')}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 ? (
              <TableRow className='hover:bg-transparent'>
                <TableCell
                  colSpan={6}
                  className='py-8 text-center text-muted-foreground'
                >
                  {loading ? t('page.loading') : emptyText}
                </TableCell>
              </TableRow>
            ) : (
              items.map((occurrence) => {
                const schedule = scheduleOf(occurrence);
                const title =
                  occurrence.scheduleTitle ??
                  schedule?.title ??
                  occurrence.scheduleId;
                const detail =
                  reasonText(t, occurrence.reason) ??
                  summaryPreview(occurrence.resultSummary) ??
                  t('page.none');
                const time = runTime(occurrence);
                return (
                  <TableRow
                    key={occurrence.id}
                    className='cursor-pointer'
                    onClick={() => onOpen(occurrence)}
                  >
                    <TableCell
                      className='font-mono text-xs whitespace-nowrap'
                      title={formatFullTime(time, locale)}
                    >
                      {formatTime(time, locale, new Date(now), true)}
                    </TableCell>
                    {showTask ? (
                      <TableCell className='max-w-72'>
                        <div className='truncate font-medium'>{title}</div>
                        <div
                          className='truncate text-xs text-muted-foreground'
                          title={detail}
                        >
                          {detail}
                        </div>
                      </TableCell>
                    ) : null}
                    <TableCell>
                      <TriggerTag occurrence={occurrence} />
                    </TableCell>
                    <TableCell>
                      <StatusTag status={occurrence.status} />
                    </TableCell>
                    <TableCell className='font-mono text-xs whitespace-nowrap'>
                      {durationOf(occurrence, now, locale) ?? t('page.none')}
                    </TableCell>
                    {showTask ? null : (
                      <TableCell className='max-w-80'>
                        <div className='truncate text-sm' title={detail}>
                          {detail}
                        </div>
                      </TableCell>
                    )}
                    <TableCell
                      className='text-right'
                      onClick={(event) => event.stopPropagation()}
                    >
                      {canRetry(occurrence, schedule, canManage) ? (
                        <RetryButton
                          occurrence={occurrence}
                          title={title}
                          onDone={onRetried}
                        />
                      ) : (
                        <Button
                          size='sm'
                          variant='ghost'
                          onClick={() => onOpen(occurrence)}
                          aria-label={t('runs.detailsOf', {
                            title,
                            time: formatFullTime(time, locale),
                          })}
                        >
                          {t('runs.details')}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
      {hasMore ? (
        <div className='flex justify-center'>
          <Button variant='outline' disabled={loading} onClick={onMore}>
            {t('page.loadMore')}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
