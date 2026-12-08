import { Hono } from 'hono';
import { notificationsListLogsRoute } from './routes/logs/list.js';
import { notificationsGetLogRoute } from './routes/logs/get.js';
import type { NotificationRouterOptions } from './route-kit/logs.js';

/** Builds the standalone log router for consumers that supply their own request middleware. */
export function createNotificationRouter({
  logs,
}: NotificationRouterOptions): Hono {
  return new Hono()
    .route('/', notificationsListLogsRoute('/logs', logs))
    .route('/', notificationsGetLogRoute('/logs/:logId', logs));
}

export type { NotificationRouterOptions } from './route-kit/logs.js';
