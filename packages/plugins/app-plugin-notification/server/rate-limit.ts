import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import { apiErrorResponse } from '@nocobase/app-server/router';
import type { Context, MiddlewareHandler } from 'hono';

import { notificationApiError } from './http-errors.js';
import type {
  NotificationConfigInput,
  NotificationRateLimit,
  NotificationRateLimitedAction,
} from './types.js';

/**
 * How often one person may call each notification route that sends, renders or writes: a test send or a retry reaches
 * a real transport, a preview runs the kind's renderer and a preference change writes. `notification.rateLimits`
 * overrides each.
 */
export const DEFAULT_NOTIFICATION_RATE_LIMITS: Readonly<
  Record<NotificationRateLimitedAction, NotificationRateLimit>
> = {
  channelTest: { max: 10, windowMs: 60_000 },
  deliveryRetry: { max: 10, windowMs: 60_000 },
  kindPreview: { max: 60, windowMs: 60_000 },
  preferencesUpdate: { max: 60, windowMs: 60_000 },
};

/** The most people counted at once per route; past it the oldest window is dropped, so memory stays bounded. */
const MAX_TRACKED_USERS = 10_000;

/** The OpenAPI response of a rate-limited route. */
export const rateLimitedResponse: ReturnType<typeof apiErrorResponse> =
  apiErrorResponse(
    429,
    'The signed-in user made too many of these requests (`RATE_LIMITED`); retry after `Retry-After` seconds.',
  );

interface RateWindow {
  count: number;
  readonly resetAt: number;
}

/**
 * Counts requests per signed-in user in fixed windows and answers `429 RATE_LIMITED` with `Retry-After`, in seconds,
 * once a user exceeds the action's limit. Runs after authentication. The counters live in this process: no external
 * store is needed, and each instance of a multi-instance deployment counts on its own.
 */
export function notificationRateLimit(
  action: NotificationRateLimitedAction,
  config?: { get?<T>(key: string): T | undefined },
  now: () => number = Date.now,
): MiddlewareHandler<AuthEnv> {
  const limit =
    config?.get?.<NotificationConfigInput>('notification')?.rateLimits?.[
      action
    ] ?? DEFAULT_NOTIFICATION_RATE_LIMITS[action];
  // Every window has the same length and an entry is re-inserted when its window restarts, so insertion order is
  // expiry order: expired entries are always at the front.
  const windows = new Map<string, RateWindow>();
  return async (context, next) => {
    const userId = context.get('auth')?.user.id;
    if (userId === undefined) return next();
    const time = now();
    for (const [key, window] of windows) {
      if (window.resetAt > time) break;
      windows.delete(key);
    }
    let window = windows.get(userId);
    if (!window) {
      if (windows.size >= MAX_TRACKED_USERS) {
        const oldest = windows.keys().next();
        if (!oldest.done) windows.delete(oldest.value);
      }
      window = { count: 0, resetAt: time + limit.windowMs };
      windows.set(userId, window);
    }
    window.count += 1;
    if (window.count <= limit.max) return next();
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((window.resetAt - time) / 1000),
    );
    context.header('Retry-After', String(retryAfterSeconds));
    throw notificationApiError(context as unknown as Context, {
      status: 'RESOURCE_EXHAUSTED',
      reason: 'RATE_LIMITED',
      key: 'errors.rateLimited',
      params: { retryAfterSeconds },
    });
  };
}
