export { default } from './plugin.js';
export {
  schedulerReadinessToken,
  type SchedulerReadiness,
  type SchedulerBackendReadiness,
  type SchedulerBackendStatus,
} from './readiness.js';
export {
  defineSchedulerConfig,
  type SchedulerConfig,
  type SchedulerSettings,
} from './config.js';
/** @deprecated Register schedules with `@nocobase/jobs`; see `server/legacy-compat.ts`. */
export {
  defineSchedule,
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
