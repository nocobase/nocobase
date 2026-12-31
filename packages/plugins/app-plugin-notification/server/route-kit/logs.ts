import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import type { AuthorizationEnv } from '@nocobase/app-plugin-authorization';
import type { MiddlewareHandler } from 'hono';
import { notificationAccess } from '../../shared/access.js';
import type { NotificationLogs } from '@nocobase/notification';

/** Reusable tags for this plugin's API routes. */
export const tags: string[] = ['Notification'];

/** Reusable logsAccess for this plugin's API routes. */
export const logsAccess =
  'Requires the `read` action of the `notification` settings item; without it the route answers 403 `AUTHORIZATION_DENIED`.';

export interface NotificationRouterOptions {
  readonly logs: Pick<NotificationLogs, 'get' | 'listDetails'>;
  /** Signs the request in, such as the authentication plugin's `required()`. Required: the log is never anonymous. */
  readonly authenticate: MiddlewareHandler<AuthEnv>;
  /** Sets up `authz` for the request, such as the authorization plugin's `middleware()`. */
  readonly authorize: MiddlewareHandler<AuthorizationEnv>;
  /** Checks the grant; defaults to the `read` action of the `notification` settings item. */
  readonly access?: MiddlewareHandler<NotificationLogsEnv>;
}
export type NotificationLogsEnv = {
  Variables: AuthEnv['Variables'] & AuthorizationEnv['Variables'];
};

/** Require the notification settings read grant before accessing the log. */
export const requireLogAccess: MiddlewareHandler<NotificationLogsEnv> = async (
  context,
  next,
) => {
  await context.get('authz').require(notificationAccess('read'));
  await next();
};
/** Reusable notificationErrorHandler for this plugin's API routes. */
export { notificationErrorHandler } from '../http-errors.js';

/** @deprecated Retained for ejected routes. NotificationLogDetailsSchema for this plugin's API routes. */
export { NotificationLogDetailsSchema } from '../routes/schemas.js';

/** @deprecated Retained for ejected routes. NotificationLogListQuery for this plugin's API routes. */
export { NotificationLogListQuery } from '../routes/schemas.js';

/** Reusable encodePageToken for this plugin's API routes. */
export { encodePageToken } from '../routes/page-token.js';

/** Reusable parsePageToken for this plugin's API routes. */
export { parsePageToken } from '../routes/page-token.js';

/** Reusable notificationRuntimeToken for this plugin's API routes. */
export { notificationRuntimeToken } from '../runtime.js';

/** Reusable notificationApiError for this plugin's API routes. */
export { notificationApiError } from '../http-errors.js';

/** @deprecated Retained for ejected routes. NotificationLogParams for this plugin's API routes. */
export { NotificationLogParams } from '../routes/schemas.js';
