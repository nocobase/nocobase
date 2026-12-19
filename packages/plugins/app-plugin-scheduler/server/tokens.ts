/**
 * The Scheduler's former extension point.
 *
 * @deprecated Register schedules with `jobExecutorServiceToken.getScheduleExecutor(scope).addJob({ ..., meta: {
 * visibility: 'business', title } })` from `@nocobase/app-server/jobs`; the Scheduler records and shows every job
 * that sets `meta.visibility`.
 */
export {
  schedulerServiceToken,
  type SchedulerService,
  type ScheduleDefinition,
  type ScheduleTargetType,
  type ScheduleTargetHandle,
  type ScheduleTargetReference,
  type ScheduleExecutionCompletion,
  type ScheduleExecutionContext,
  type ScheduleTargetStartResult,
  type JsonObject,
  type JsonValue,
} from './legacy-compat.js';
