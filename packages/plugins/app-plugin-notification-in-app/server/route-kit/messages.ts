import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import { apiErrorResponse } from '@nocobase/app-server/router';
import { type Context, type MiddlewareHandler } from 'hono';
import { inAppNotificationApiError } from '../http-errors.js';
import type { InAppItem } from '../types.js';
/** Reusable tags for this plugin's API routes. */
export const tags: string[] = ['NotificationInApp'];

/** Reusable inboxDescription for this plugin's API routes. */
export const inboxDescription =
  "Reads and changes only the signed-in user's inbox; another user's message answers 404.";

/** Reusable inboxErrorResponses for this plugin's API routes. */
export const inboxErrorResponses: Record<
  number,
  ReturnType<typeof apiErrorResponse>
> = {
  401: apiErrorResponse(401),
  500: apiErrorResponse(500),
};

/** Reusable messageNotFoundResponse for this plugin's API routes. */
export const messageNotFoundResponse: ReturnType<typeof apiErrorResponse> =
  apiErrorResponse(
    404,
    "No message with this id is in the signed-in user's inbox (`IN_APP_NOTIFICATION_NOT_FOUND`).",
  );

/** Reusable InAppRouterEnv for this plugin's API routes. */
export type InAppRouterEnv = {
  Variables: AuthEnv['Variables'] & { notificationUserId: string };
};

/** Reusable messageNotFound for this plugin's API routes. */
export function messageNotFound(context: Context): Error {
  return inAppNotificationApiError(context, {
    status: 'NOT_FOUND',
    reason: 'IN_APP_NOTIFICATION_NOT_FOUND',
    key: 'notFound',
  });
}

/** Reusable encodePageToken for this plugin's API routes. */
export function encodePageToken(item: InAppItem): string {
  return Buffer.from(
    JSON.stringify({ createdAt: item.createdAt, id: item.id }),
  ).toString('base64url');
}

/** Reusable parsePageToken for this plugin's API routes. */
export function parsePageToken(
  value: string,
): { readonly createdAt: string; readonly id: string } | undefined {
  try {
    const parsed: unknown = JSON.parse(
      Buffer.from(value, 'base64url').toString('utf8'),
    );
    if (
      !isRecord(parsed) ||
      typeof parsed.createdAt !== 'string' ||
      !isCanonicalTimestamp(parsed.createdAt) ||
      typeof parsed.id !== 'string' ||
      parsed.id.length === 0
    )
      return undefined;
    return { createdAt: parsed.createdAt, id: parsed.id };
  } catch {
    return undefined;
  }
}

function isCanonicalTimestamp(value: string): boolean {
  const timestamp = Date.parse(value);
  return (
    Number.isFinite(timestamp) && new Date(timestamp).toISOString() === value
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
export type { InAppStore } from '../store.js';
export { inAppNotificationStoreToken } from '../tokens.js';
/** Require a signed-in user with a personal inbox. */
export const requireInboxUser: MiddlewareHandler<InAppRouterEnv> = async (
  context,
  next,
) => {
  // The user comes only from the authenticated session; nothing is read from or written to the NocoBase session.
  const userId = context.get('auth')?.user.id;
  if (!userId)
    throw inAppNotificationApiError(context as Context, {
      status: 'UNAUTHENTICATED',
      reason: 'IN_APP_NOTIFICATION_AUTHENTICATION_REQUIRED',
      key: 'authenticationRequired',
    });
  context.set('notificationUserId', userId);
  await next();
};
/** Reusable inAppNotificationApiError for this plugin's API routes. */
export { inAppNotificationApiError } from '../http-errors.js';

/** Reusable inAppNotificationErrorHandler for this plugin's API routes. */
export { inAppNotificationErrorHandler } from '../http-errors.js';

/** Reusable InboxListQuery for this plugin's API routes. */
export { InboxListQuery } from '../routes/schemas.js';

/** Reusable InboxMessageSchema for this plugin's API routes. */
export { InboxMessageSchema } from '../routes/schemas.js';

/** Reusable InboxUnreadCountQuery for this plugin's API routes. */
export { InboxUnreadCountQuery } from '../routes/schemas.js';

/** Reusable InboxUnreadCountSchema for this plugin's API routes. */
export { InboxUnreadCountSchema } from '../routes/schemas.js';

/** Reusable InboxMarkAllReadSchema for this plugin's API routes. */
export { InboxMarkAllReadSchema } from '../routes/schemas.js';

/** Reusable InboxMessageParams for this plugin's API routes. */
export { InboxMessageParams } from '../routes/schemas.js';
