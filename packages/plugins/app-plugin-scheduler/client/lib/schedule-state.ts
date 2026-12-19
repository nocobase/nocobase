/**
 * What the page says about a Schedule and a run, derived from the fields the API returns: whether a task needs
 * attention, which actions it offers, and the tone a state shows in.
 */
import {
  RETRYABLE_STATUSES,
  type OccurrenceStatus,
  type OccurrenceView,
  type ScheduleView,
} from '../../shared/types.js';

/** The states of the Tasks tab's status filter. */
export const STATE_FILTERS = [
  'all',
  'enabled',
  'paused',
  'attention',
  'inactive',
] as const;
export type StateFilter = (typeof STATE_FILTERS)[number];

const FAILED = new Set<OccurrenceStatus>(['failed', 'timed_out']);

/** A task that is switched on, still registered by code, and whose latest run failed. */
export function needsAttention(schedule: ScheduleView): boolean {
  return (
    schedule.scheduleStatus === 'active' &&
    schedule.lastRun !== undefined &&
    FAILED.has(schedule.lastRun.status)
  );
}

export function matchesState(
  schedule: ScheduleView,
  filter: StateFilter,
): boolean {
  switch (filter) {
    case 'all':
      return true;
    case 'enabled':
      return schedule.scheduleStatus === 'active';
    case 'paused':
      return schedule.scheduleStatus === 'paused';
    case 'attention':
      return needsAttention(schedule);
    case 'inactive':
      return schedule.scheduleStatus === 'inactive';
  }
}

/** Whether the search text matches the task's title, scope or job name. */
export function matchesSearch(schedule: ScheduleView, search: string): boolean {
  const query = search.trim().toLowerCase();
  if (!query) return true;
  return [
    schedule.title,
    schedule.scope,
    schedule.jobName,
    schedule.description,
  ]
    .filter((value): value is string => typeof value === 'string')
    .some((value) => value.toLowerCase().includes(query));
}

/** What an administrator may do with a task here: both the code and `manage` must allow it, as the API checks. */
export interface ScheduleCapabilities {
  readonly canToggle: boolean;
  readonly canRun: boolean;
}

export function capabilitiesOf(
  schedule: ScheduleView,
  canManage: boolean,
): ScheduleCapabilities {
  const registered = schedule.lifecycleState === 'active';
  return {
    canToggle: canManage && registered && schedule.pausable,
    canRun: canManage && registered && schedule.manualTrigger,
  };
}

/** Whether a run can be retried from the page: a failed or interrupted run of a task that allows manual runs. */
export function canRetry(
  occurrence: Pick<OccurrenceView, 'status'>,
  schedule: ScheduleView | undefined,
  canManage: boolean,
): boolean {
  return (
    schedule !== undefined &&
    capabilitiesOf(schedule, canManage).canRun &&
    RETRYABLE_STATUSES.includes(occurrence.status)
  );
}

/** The time a run is listed by: its planned time. */
export function runTime(occurrence: OccurrenceView): string {
  return occurrence.scheduledAt || occurrence.startedAt;
}

export type StatusTone = 'success' | 'danger' | 'warning' | 'muted' | 'info';

export function statusTone(status: OccurrenceStatus): StatusTone {
  switch (status) {
    case 'succeeded':
      return 'success';
    case 'failed':
    case 'timed_out':
      return 'danger';
    case 'skipped':
    case 'interrupted':
    case 'cancelled':
      return 'warning';
    case 'running':
    case 'pending':
    case 'waiting':
      return 'info';
    default:
      return 'muted';
  }
}

/** The statuses the Runs filter offers, in the order it lists them. */
export const STATUS_FILTERS: readonly OccurrenceStatus[] = [
  'succeeded',
  'failed',
  'skipped',
  'interrupted',
  'running',
  'pending',
];

/** The next planned run among the active tasks, earliest first. */
export function nextToRun(
  schedules: readonly ScheduleView[],
): ScheduleView | undefined {
  return schedules
    .filter(
      (schedule) =>
        schedule.scheduleStatus === 'active' &&
        schedule.nextRunAt !== undefined,
    )
    .sort((a, b) => Date.parse(a.nextRunAt!) - Date.parse(b.nextRunAt!))[0];
}
