import { Hono } from 'hono';
import { notificationsListLogsRoute } from './route-kit/dispatches.js';
import { notificationsGetLogRoute } from './route-kit/dispatches.js';
import {
  requireLogAccess,
  type NotificationRouterOptions,
} from './route-kit/logs.js';

/**
 * Builds the standalone log router. The caller passes its authentication and authorization middleware: the log lists
 * every send of the application, so it is never mounted without them.
 */
export function createNotificationRouter({
  logs,
  authenticate,
  authorize,
  access = requireLogAccess,
}: NotificationRouterOptions): Hono {
  if (typeof authenticate !== 'function' || typeof authorize !== 'function')
    throw new TypeError(
      'createNotificationRouter() requires authenticate and authorize middleware.',
    );
  return new Hono()
    .route(
      '/',
      notificationsListLogsRoute(
        '/logs',
        logs,
        authenticate,
        authorize,
        access,
      ),
    )
    .route(
      '/',
      notificationsGetLogRoute(
        '/logs/:logId',
        logs,
        authenticate,
        authorize,
        access,
      ),
    );
}

export type { NotificationRouterOptions } from './route-kit/logs.js';
