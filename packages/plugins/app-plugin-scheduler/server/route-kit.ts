import type { MiddlewareHandler } from 'hono';
import { type AuthorizationEnv } from '@nocobase/app-plugin-authorization';
import { ApiError, apiErrorResponse } from '@nocobase/app-server/router';
import { createMiddleware } from 'hono/factory';
import {
  SCHEDULER_SETTINGS_ID,
  type SchedulerAction,
} from './authorization.js';
/** The URL namespace of this plugin, and the `domain` of every error it reports. */
export const SCHEDULER_ERROR_DOMAIN: string = 'scheduler';

/** Reusable tags for this plugin's API routes. */
export const tags: string[] = ['Scheduler'];

/** Reusable scheduleNotFoundResponse for this plugin's API routes. */
export const scheduleNotFoundResponse: ReturnType<typeof apiErrorResponse> =
  apiErrorResponse(
    404,
    'No Schedule with this id exists in the application (`SCHEDULE_NOT_FOUND`).',
  );

/** Reusable readDescription for this plugin's API routes. */
export const readDescription =
  'Requires `read` on the `scheduler.schedules` settings item; without it the route answers 403 `SCHEDULE_ACCESS_REQUIRED` before any Schedule is looked up.';

/** Reusable manageDescription for this plugin's API routes. */
export const manageDescription =
  'Requires `manage` on the `scheduler.schedules` settings item; without it the route answers 403 `SCHEDULE_MANAGE_REQUIRED` before any Schedule is looked up.';

const deniedReasons: Readonly<Record<SchedulerAction, string>> = {
  read: 'SCHEDULE_ACCESS_REQUIRED',
  manage: 'SCHEDULE_MANAGE_REQUIRED',
};

/**
 * Checks one action of the `scheduler.schedules` settings item. It runs before validation and before any Schedule is
 * looked up, so a caller without it cannot probe which ids exist. `read` and `manage` are separate grants: neither
 * implies the other.
 */
export function requireSettings(
  action: SchedulerAction,
): MiddlewareHandler<AuthorizationEnv> {
  return createMiddleware<AuthorizationEnv>(async (context, next) => {
    const allowed = await context.get('authz').can({
      resource: { type: 'settings', id: SCHEDULER_SETTINGS_ID },
      action,
    });
    if (!allowed)
      throw new ApiError({
        status: 'PERMISSION_DENIED',
        reason: deniedReasons[action],
        domain: SCHEDULER_ERROR_DOMAIN,
        message:
          action === 'read'
            ? 'Schedule access is required.'
            : 'Permission to manage Schedules is required.',
      });
    await next();
  });
}

/** Reusable scheduleNotFound for this plugin's API routes. */
export function scheduleNotFound(scheduleId: string): ApiError {
  return new ApiError({
    status: 'NOT_FOUND',
    reason: 'SCHEDULE_NOT_FOUND',
    domain: SCHEDULER_ERROR_DOMAIN,
    message: `Schedule ${scheduleId} was not found.`,
  });
}

/** Reusable schedulerServiceToken for this plugin's API routes. */
export { schedulerServiceToken } from './services/scheduler.js';

/** Reusable ScheduleNotFoundError for this plugin's API routes. */
export { ScheduleNotFoundError } from './store.js';

/** Reusable encodeHistoryPageToken for this plugin's API routes. */
export { encodeHistoryPageToken } from './routes/schemas.js';

/** Reusable HistoryListQuery for this plugin's API routes. */
export { HistoryListQuery } from './routes/schemas.js';

/** Reusable HistoryPageMeta for this plugin's API routes. */
export { HistoryPageMeta } from './routes/schemas.js';

/** Reusable ScheduleOccurrenceSchema for this plugin's API routes. */
export { ScheduleOccurrenceSchema } from './routes/schemas.js';

/** Reusable ScheduleListQuery for this plugin's API routes. */
export { ScheduleListQuery } from './routes/schemas.js';

/** Reusable SchedulePageMeta for this plugin's API routes. */
export { SchedulePageMeta } from './routes/schemas.js';

/** Reusable ScheduleSchema for this plugin's API routes. */
export { ScheduleSchema } from './routes/schemas.js';

/** Reusable ScheduleDetailSchema for this plugin's API routes. */
export { ScheduleDetailSchema } from './routes/schemas.js';

/** Reusable ScheduleParams for this plugin's API routes. */
export { ScheduleParams } from './routes/schemas.js';

/** Reusable encodeOccurrencePageToken for this plugin's API routes. */
export { encodeOccurrencePageToken } from './routes/schemas.js';

/** Reusable OccurrenceListQuery for this plugin's API routes. */
export { OccurrenceListQuery } from './routes/schemas.js';
