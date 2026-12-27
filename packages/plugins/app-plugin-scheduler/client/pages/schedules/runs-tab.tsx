/**
 * The Runs tab: the runs of every task, newest planned time first, filtered by task, status, trigger and time range
 * (the last 30 days by default), page by page by cursor. Tasks removed from code keep their history here. A row opens
 * the run's drawer.
 */
import { useEffect, type ReactElement } from 'react';

import {
  usePagedOccurrences,
  useSchedulerApi,
  type OccurrenceView,
  type ScheduleView,
  type SchedulerSettingsView,
} from '../../lib/api.js';
import { useSchedulerTranslation } from '../../lib/i18n.js';
import { HistoryEmpty, HistoryFilterBar } from './history-filters.js';
import { useHistoryFilters } from './history-state.js';
import { OccurrenceList } from './occurrence-list.js';
import { LoadError } from './parts.js';

export function RunsTab({
  schedules,
  settings,
  now,
  canManage,
  revision,
  onOpen,
  onRetried,
  onLoadingChange,
}: {
  readonly schedules: readonly ScheduleView[];
  readonly settings?: SchedulerSettingsView;
  readonly now: number;
  readonly canManage: boolean;
  /** Changes after an action, so the history loads again. */
  readonly revision: number;
  readonly onOpen: (occurrence: OccurrenceView) => void;
  readonly onRetried: () => void;
  /** Reports whether the run history is loading so the page header Refresh can reflect it. */
  readonly onLoadingChange?: (loading: boolean) => void;
}): ReactElement {
  const { t } = useSchedulerTranslation();
  const api = useSchedulerApi();
  const filters = useHistoryFilters('month');
  const runs = usePagedOccurrences(
    (pageToken) => api.listOccurrences(filters.query, pageToken),
    JSON.stringify([filters.query, revision]),
  );
  useEffect(() => {
    onLoadingChange?.(runs.loading);
    return () => onLoadingChange?.(false);
  }, [runs.loading, onLoadingChange]);
  const retention = settings?.retentionDays.value;
  return (
    <div className='space-y-4'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <HistoryFilterBar
          filters={filters}
          schedules={schedules}
          empty={!runs.loading && !runs.error && runs.items.length === 0}
        />
        {typeof retention === 'number' ? (
          <span className='text-xs text-muted-foreground'>
            {t('runs.kept', { count: retention })}
          </span>
        ) : null}
      </div>
      {runs.error ? (
        <LoadError
          title={t('runs.loadFailed')}
          error={runs.error}
          onRetry={runs.reload}
          retrying={runs.loading}
          keepsRows={runs.items.length > 0}
        />
      ) : null}
      {runs.error && runs.items.length === 0 ? null : (
        <OccurrenceList
          items={runs.items}
          loading={runs.loading}
          hasMore={runs.hasMore}
          onMore={runs.more}
          onOpen={onOpen}
          now={now}
          empty={<HistoryEmpty filters={filters} />}
          canManage={canManage}
          scheduleOf={(occurrence) =>
            schedules.find((schedule) => schedule.id === occurrence.scheduleId)
          }
          onRetried={onRetried}
          showTask
        />
      )}
    </div>
  );
}
