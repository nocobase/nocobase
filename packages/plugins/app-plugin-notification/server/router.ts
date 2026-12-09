import { Hono, type MiddlewareHandler } from 'hono';
import { notificationsListLogsRoute } from './routes/logs/list.js';
import { notificationsGetLogRoute } from './routes/logs/get.js';
import type { NotificationRouterOptions } from './route-kit/logs.js';

const passThrough: MiddlewareHandler = async (_context, next) => {
  await next();
};

/** Builds the standalone log router for consumers that supply their own request middleware. */
export function createNotificationRouter({
  logs,
}: NotificationRouterOptions): Hono {
  return new Hono()
    .route(
      '/',
      notificationsListLogsRoute(
        '/logs',
        logs,
        passThrough,
        passThrough,
        passThrough,
      ),
    )
    .route(
      '/',
      notificationsGetLogRoute(
        '/logs/:logId',
        logs,
        passThrough,
        passThrough,
        passThrough,
      ),
    );
}

export type { NotificationRouterOptions } from './route-kit/logs.js';
