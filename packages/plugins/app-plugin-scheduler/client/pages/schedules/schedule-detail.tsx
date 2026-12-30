/**
 * One task in place of the tabs: a header with its type and state and the controls its code and the reader's
 * permission allow, the facts about its rule and how it may be operated, its next three planned runs, and its own run
 * history with status, trigger and time filters.
 */
import { useLocale } from '@nocobase/i18n/client';
import { ArrowLeftIcon } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link } from 'react-router';

import { PageHeader } from '../../components/page-header.js';
import { StatusBadge } from '../../components/status-badge.js';
import {
  useLoad,
  usePagedOccurrences,
  useSchedulerApi,
  type OccurrenceView,
  type ScheduleDetailView,
} from '../../lib/api.js';
import { useCronDescriber } from '../../lib/cron.js';
import {
  describeRule,
  formatFullTime,
  isCommonCron,
  ruleExpression,
  utcOffset,
} from '../../lib/format.js';
import { useSchedulerTranslation } from '../../lib/i18n.js';
import { HistoryEmpty, HistoryFilterBar } from './history-filters.js';
import { showsAllRuns, useHistoryFilters } from './history-state.js';
import { OccurrenceList } from './occurrence-list.js';
import {
  Card,
  Facts,
  LoadError,
  ScheduleStatusTag,
  VisibilityTag,
} from './parts.js';
import { ScheduleActions } from './schedule-actions.js';

export function ScheduleDetail({
  id,
  now,
  canManage,
  revision,
  onBack,
  onOpenRun,
  onChanged,
}: {
  readonly id: string;
  readonly now: number;
  readonly canManage: boolean;
  /** Changes after an action, so the task and its runs load again. */
  readonly revision: number;
  /** Leaves a task that could not be loaded; the header's breadcrumb is the way back from the others. */
  readonly onBack: () => void;
  readonly onOpenRun: (occurrence: OccurrenceView) => void;
  readonly onChanged: () => void;
}): ReactElement {
  const { t } = useSchedulerTranslation();
  const api = useSchedulerApi();
  const detail = useLoad(() => api.getSchedule(id), `${id}#${revision}`);
  return (
    <div className='space-y-4'>
      {detail.error && !detail.data ? (
        <>
          <Link
            to='?'
            onClick={(event) => {
              event.preventDefault();
              onBack();
            }}
            className='inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground'
          >
            <ArrowLeftIcon className='size-4' />
            {t('detail.back')}
          </Link>
          <LoadError
            title={t('detail.notFound')}
            error={detail.error}
            onRetry={detail.reload}
            retrying={detail.loading}
          />
        </>
      ) : detail.data ? (
        <DetailBody
          schedule={detail.data}
          now={now}
          canManage={canManage}
          revision={revision}
          onOpenRun={onOpenRun}
          onChanged={onChanged}
        />
      ) : (
        <p role='status' className='text-sm text-muted-foreground'>
          {t('page.loading')}
        </p>
      )}
    </div>
  );
}

function DetailBody({
  schedule,
  now,
  canManage,
  revision,
  onOpenRun,
  onChanged,
}: {
  readonly schedule: ScheduleDetailView;
  readonly now: number;
  readonly canManage: boolean;
  readonly revision: number;
  readonly onOpenRun: (occurrence: OccurrenceView) => void;
  readonly onChanged: () => void;
}): ReactElement {
  const { t } = useSchedulerTranslation();
  const { locale } = useLocale();
  const api = useSchedulerApi();
  const describer = useCronDescriber(
    schedule.cron !== undefined && !isCommonCron(schedule.cron),
  );
  const filters = useHistoryFilters('all');
  const runs = usePagedOccurrences(
    (pageToken) =>
      api.listScheduleOccurrences(schedule.id, filters.query, pageToken),
    JSON.stringify([schedule.id, filters.query, revision]),
  );
  // Nothing to filter while the task has no run at all.
  const neverRan =
    !runs.loading &&
    !runs.error &&
    runs.items.length === 0 &&
    showsAllRuns(filters);
  const policy =
    !schedule.pausable && !schedule.manualTrigger
      ? t('detail.policyReadOnly')
      : [
          t(schedule.pausable ? 'detail.pausable' : 'detail.notPausable'),
          t(schedule.manualTrigger ? 'detail.manual' : 'detail.notManual'),
        ].join(' · ');
  const offset = schedule.cron ? utcOffset(schedule.timezone) : '';
  return (
    <>
      <PageHeader
        level={2}
        title={schedule.title}
        badges={
          <>
            <VisibilityTag visibility={schedule.visibility} />
            <ScheduleStatusTag schedule={schedule} />
            {schedule.running ? (
              <StatusBadge tone='info' dot>
                {t('detail.running')}
              </StatusBadge>
            ) : null}
          </>
        }
        description={schedule.description}
        actions={
          <ScheduleActions
            schedule={schedule}
            canManage={canManage}
            onChanged={onChanged}
          />
        }
      />
      {schedule.lifecycleState === 'inactive' ? (
        <p className='rounded-lg border bg-muted/40 px-3 py-2 text-sm text-muted-foreground'>
          {t('detail.inactive')}
        </p>
      ) : null}
      <Card title={t('detail.facts')} aside={t('detail.syncedFromCode')}>
        <Facts
          items={[
            {
              key: 'scope',
              label: t('detail.scope'),
              value: `${schedule.scope} / ${schedule.jobName}`,
              mono: true,
            },
            {
              key: 'rule',
              label: t('detail.rule'),
              value: (
                <>
                  {describeRule(schedule, t, locale, describer)}{' '}
                  <span className='font-mono text-xs text-muted-foreground'>
                    ({ruleExpression(schedule)})
                  </span>
                </>
              ),
            },
            {
              key: 'timezone',
              label: t('detail.timezone'),
              value: offset
                ? `${schedule.timezone} (${offset})`
                : schedule.timezone,
              mono: true,
            },
            {
              key: 'backend',
              label: t('detail.backend'),
              value: schedule.backendName,
              mono: true,
            },
            { key: 'policy', label: t('detail.policy'), value: policy },
            {
              key: 'overlap',
              label: t('detail.overlap'),
              value: t(`detail.overlaps.${schedule.overlap}`),
            },
            {
              key: 'totals',
              label: t('detail.totals'),
              value: t('detail.totalsValue', {
                runs: schedule.runCount,
                succeeded: schedule.succeededCount,
              }),
            },
          ]}
        />
        <div className='mt-4 border-t pt-3'>
          <div className='text-xs text-muted-foreground'>
            {t('detail.upcoming')}
          </div>
          {schedule.upcomingRuns.length > 0 ? (
            <ul className='mt-1.5 flex flex-wrap gap-2'>
              {schedule.upcomingRuns.map((time) => (
                <li
                  key={time}
                  className='rounded-md border bg-muted/40 px-2 py-1 font-mono text-xs'
                >
                  {formatFullTime(time, locale)}
                </li>
              ))}
            </ul>
          ) : (
            <p className='mt-1 text-sm text-muted-foreground'>
              {t('detail.noUpcoming')}
            </p>
          )}
        </div>
      </Card>
      <section className='space-y-3'>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <h3 className='text-sm font-semibold'>{t('detail.runs')}</h3>
          <span className='text-xs text-muted-foreground'>
            {t('detail.runsHint')}
          </span>
        </div>
        {neverRan ? null : (
          <HistoryFilterBar
            filters={filters}
            empty={!runs.loading && !runs.error && runs.items.length === 0}
          />
        )}
        {runs.error ? (
          <LoadError
            title={t('runs.loadFailed')}
            error={runs.error}
            onRetry={runs.reload}
            retrying={runs.loading}
            density='inline'
            keepsRows={runs.items.length > 0}
          />
        ) : null}
        {runs.error && runs.items.length === 0 ? null : (
          <OccurrenceList
            items={runs.items}
            loading={runs.loading}
            hasMore={runs.hasMore}
            onMore={runs.more}
            onOpen={onOpenRun}
            now={now}
            empty={<HistoryEmpty filters={filters} density='inline' />}
            canManage={canManage}
            scheduleOf={() => schedule}
            onRetried={onChanged}
          />
        )}
      </section>
    </>
  );
}
