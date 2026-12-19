import type { Context, MiddlewareHandler } from 'hono';
import { type AuthorizationEnv } from '@nocobase/app-plugin-authorization';
import type { AuditRouteOptions } from '@nocobase/audit';
import { i18nToken } from '@nocobase/app-server/i18n';
import { ApiError, apiErrorResponse } from '@nocobase/app-server/router';
import { getRequestTranslator } from '@nocobase/i18n/server';
import type { ServiceContainer } from '@nocobase/service-provider';
import { createMiddleware } from 'hono/factory';

import { scheduleAccess, type SchedulerAction } from '../shared/access.js';
import type { LabelTranslator } from './service.js';
import { OccurrenceNotFoundError, ScheduleNotFoundError } from './store.js';
import labels from './locales/en-US.js';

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

/** Reusable occurrenceNotFoundResponse for this plugin's API routes. */
export const occurrenceNotFoundResponse: ReturnType<typeof apiErrorResponse> =
  apiErrorResponse(
    404,
    'No run with this id exists in the application (`OCCURRENCE_NOT_FOUND`).',
  );

/** Reusable unavailableResponse for this plugin's API routes. */
export const unavailableResponse: ReturnType<typeof apiErrorResponse> =
  apiErrorResponse(
    503,
    'The plugin that registers the Schedule is not running in this instance, or its executor could not take the run (`SCHEDULER_UNAVAILABLE`).',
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
    const allowed = await context.get('authz').can(scheduleAccess(action));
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

/** Whether the caller may change Schedules, for the page to show its buttons. */
export async function canManageSchedules(
  context: Pick<Context<AuthorizationEnv>, 'get'>,
): Promise<boolean> {
  return context.get('authz').can(scheduleAccess('manage'));
}

/** Every answer of this plugin is per user and changes with each run: never cached. */
export const noStore: MiddlewareHandler = createMiddleware(
  async (context, next) => {
    context.header('Cache-Control', 'private, no-store');
    await next();
    context.res.headers.set('Cache-Control', 'private, no-store');
  },
);

/** Renders this plugin's not-found errors; hands the rest on. */
export function schedulerError(error: Error): Error {
  if (error instanceof ScheduleNotFoundError)
    return new ApiError({
      status: 'NOT_FOUND',
      reason: 'SCHEDULE_NOT_FOUND',
      domain: SCHEDULER_ERROR_DOMAIN,
      message: `Schedule ${error.scheduleId} was not found.`,
    });
  if (error instanceof OccurrenceNotFoundError)
    return new ApiError({
      status: 'NOT_FOUND',
      reason: 'OCCURRENCE_NOT_FOUND',
      domain: SCHEDULER_ERROR_DOMAIN,
      message: `Run ${error.occurrenceId} was not found.`,
    });
  return error;
}

/**
 * Translates the titles plugins register (`{ key, ns }`) into the language of the request, from their server locales,
 * falling back to the text stored with the Schedule.
 */
export function labelTranslator(
  context: Context,
  container: ServiceContainer,
): LabelTranslator {
  let translate:
    ((key: string, options: Record<string, unknown>) => string) | undefined;
  try {
    translate = getRequestTranslator(context) as typeof translate;
  } catch {
    // A router mounted without the i18n middleware: the application's default language.
    translate = container.has(i18nToken)
      ? container.resolve(i18nToken).getFixedT('@nocobase/app-plugin-scheduler')
      : undefined;
  }
  return ({ key, ns }, defaultValue) => {
    if (!translate) return defaultValue;
    const text = translate(key, { ns, defaultValue });
    return typeof text === 'string' && text && text !== key
      ? text
      : defaultValue;
  };
}

/** The signed-in user's id, recorded on a manual run. */
export function userIdOf(context: Context): string | undefined {
  const auth = context.get('auth' as never) as
    { user?: { id?: unknown } } | undefined;
  const id = auth?.user?.id;
  return typeof id === 'string' ||
    typeof id === 'number' ||
    typeof id === 'bigint'
    ? String(id)
    : undefined;
}

type Operation = keyof typeof labels.audit.operations;

/** The audit log's name for a write, in every language the server speaks. */
export function auditOperationName(
  operation: Operation,
): NonNullable<AuditRouteOptions['operationName']> {
  return {
    ns: '@nocobase/app-plugin-scheduler',
    key: `audit.operations.${operation}`,
    defaultValue: labels.audit.operations[operation],
  };
}

/** Reusable schedulerAdministrationToken for this plugin's API routes. */
export { schedulerAdministrationToken } from './service.js';

/** Reusable route schemas for this plugin's API routes. */
export {
  ConfigUpdateInput,
  ConfigChangeSchema,
  OccurrenceListQuery,
  OccurrenceParams,
  OccurrencePageMeta,
  OccurrenceSchema,
  RunReceiptSchema,
  ScheduleDetailSchema,
  ScheduleListQuery,
  SchedulePageMeta,
  ScheduleParams,
  ScheduleSchema,
  encodePageToken,
  occurrenceQueryOf,
} from './routes/schemas.js';
