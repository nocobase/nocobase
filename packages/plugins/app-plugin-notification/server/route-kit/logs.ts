import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { AuthorizationEnv } from '@nocobase/app-plugin-authorization';
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono, type MiddlewareHandler } from 'hono';
import { NOTIFICATION_SETTINGS_RESOURCE } from '../../shared/access.js';
import {
  notificationApiError,
  notificationErrorHandler,
} from '../http-errors.js';
import type { NotificationLogs } from '../logs.js';
import { encodePageToken, parsePageToken } from '../routes/page-token.js';
import {
  NotificationLogDetailsSchema,
  NotificationLogListQuery,
  NotificationLogParams,
} from '../routes/schemas.js';

/** Reusable tags for this plugin's API routes. */
export const tags: string[] = ['Notification'];

/** Reusable logsAccess for this plugin's API routes. */
export const logsAccess =
  'Requires the `read` action of the `notification` settings item; without it the route answers 403 `AUTHORIZATION_DENIED`.';

export interface NotificationRouterOptions {
  readonly logs: Pick<NotificationLogs, 'get' | 'listDetails'>;
}
export type NotificationLogsEnv = {
  Variables: AuthEnv['Variables'] & AuthorizationEnv['Variables'];
};

/** Require the notification settings read grant before accessing the log. */
export const requireLogAccess: MiddlewareHandler<NotificationLogsEnv> = async (
  context,
  next,
) => {
  await context
    .get('authz')
    .require({ resource: NOTIFICATION_SETTINGS_RESOURCE, action: 'read' });
  await next();
};
/** Reusable notificationErrorHandler for this plugin's API routes. */
export { notificationErrorHandler } from '../http-errors.js';

/** Reusable NotificationLogDetailsSchema for this plugin's API routes. */
export { NotificationLogDetailsSchema } from '../routes/schemas.js';

/** Reusable NotificationLogListQuery for this plugin's API routes. */
export { NotificationLogListQuery } from '../routes/schemas.js';

/** Reusable encodePageToken for this plugin's API routes. */
export { encodePageToken } from '../routes/page-token.js';

/** Reusable parsePageToken for this plugin's API routes. */
export { parsePageToken } from '../routes/page-token.js';

/** Reusable notificationRuntimeToken for this plugin's API routes. */
export { notificationRuntimeToken } from '../runtime.js';

/** Reusable notificationApiError for this plugin's API routes. */
export { notificationApiError } from '../http-errors.js';

/** Reusable NotificationLogParams for this plugin's API routes. */
export { NotificationLogParams } from '../routes/schemas.js';

export function notificationsGetLogRoute(
  path: string,
  logs: NotificationRouterOptions['logs'],
  authenticate: MiddlewareHandler<AuthEnv>,
  authorize: MiddlewareHandler<AuthorizationEnv>,
  access: MiddlewareHandler<NotificationLogsEnv>,
): Hono<NotificationLogsEnv> {
  return new Hono<NotificationLogsEnv>().onError(notificationErrorHandler).get(
    path,
    authenticate,
    authorize,
    access,
    describeRoute({
      tags,
      summary: 'Get a notification log',
      operationId: 'notificationsGetLog',
      description: `One notification with its deliveries, attempts and retry audits. ${logsAccess}`,
      responses: {
        200: dataResponse(NotificationLogDetailsSchema),
        ...apiErrorResponses,
        404: apiErrorResponse(
          404,
          'No notification log has this id (`NOTIFICATION_LOG_NOT_FOUND`).',
        ),
      },
    }),
    apiValidator('param', NotificationLogParams),
    async (context) => {
      const { logId } = context.req.valid('param');
      const details = await logs.get(logId);
      if (!details)
        throw notificationApiError(context, {
          status: 'NOT_FOUND',
          reason: 'NOTIFICATION_LOG_NOT_FOUND',
          key: 'errors.logNotFound',
        });
      return context.json({ data: details });
    },
  );
}

export function notificationsListLogsRoute(
  path: string,
  logs: NotificationRouterOptions['logs'],
  authenticate: MiddlewareHandler<AuthEnv>,
  authorize: MiddlewareHandler<AuthorizationEnv>,
  access: MiddlewareHandler<NotificationLogsEnv>,
): Hono<NotificationLogsEnv> {
  return new Hono<NotificationLogsEnv>().onError(notificationErrorHandler).get(
    path,
    authenticate,
    authorize,
    access,
    describeRoute({
      tags,
      summary: 'List notification logs',
      operationId: 'notificationsListLogs',
      description: `Every notification the application sent, newest first, with its deliveries and attempts. Message content and recipients are never included. Pages by \`pageToken\`: pass \`meta.nextPageToken\` back unchanged; it is absent on the last page, and a token this list did not issue answers 400 \`INVALID_PAGE_TOKEN\`. ${logsAccess}`,
      responses: {
        200: listResponse(NotificationLogDetailsSchema),
        ...apiErrorResponses,
        400: apiErrorResponse(
          400,
          'The `pageToken` was not issued by this list (`INVALID_PAGE_TOKEN`).',
        ),
      },
    }),
    apiValidator('query', NotificationLogListQuery),
    async (context) => {
      const { pageSize, pageToken } = context.req.valid('query');
      const before =
        pageToken === undefined ? undefined : parsePageToken(pageToken);
      const rows = await logs.listDetails(pageSize + 1, before);
      const data = rows.slice(0, pageSize);
      const last = data.at(-1);
      return context.json({
        data,
        meta:
          rows.length > pageSize && last
            ? { nextPageToken: encodePageToken(last.log) }
            : {},
      });
    },
  );
}
