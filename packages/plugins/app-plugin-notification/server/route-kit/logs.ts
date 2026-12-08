import type { NotificationLogs } from '../logs.js';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { AuthorizationEnv } from '@nocobase/app-plugin-authorization';
import { NOTIFICATION_SETTINGS_RESOURCE } from '../../shared/access.js';
import type { MiddlewareHandler } from 'hono';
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

/** The standalone log router leaves credential checks to its caller. */
export const passThrough: MiddlewareHandler<NotificationLogsEnv> = async (
  _context,
  next,
) => {
  await next();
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
