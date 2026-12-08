import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import {
  apiErrorResponse,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
  emptyResponse,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono, type Context, type MiddlewareHandler } from 'hono';
import {
  inAppNotificationApiError,
  inAppNotificationErrorHandler,
} from '../http-errors.js';
import {
  InboxListQuery,
  InboxMessageSchema,
  InboxUnreadCountQuery,
  InboxUnreadCountSchema,
  InboxMarkAllReadSchema,
  InboxMessageParams,
} from '../routes/schemas.js';
import type { InAppStore } from '../store.js';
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

export function notificationInAppMarkMessageUnreadRoute(
  store: InAppStore,
  authenticate: MiddlewareHandler<AuthEnv>,
  path: string,
): Hono<InAppRouterEnv> {
  const router = new Hono<InAppRouterEnv>();

  return router.onError(inAppNotificationErrorHandler).post(
    path,
    authenticate,
    requireInboxUser,
    describeRoute({
      tags,
      summary: 'Mark a message unread',
      operationId: 'notificationInAppMarkMessageUnread',
      description: inboxDescription,
      ...cliRoute({
        command: 'inbox mark-unread',
        flags: { messageId: { name: 'message' } },
      }),
      responses: {
        200: dataResponse(InboxMessageSchema, 'The message after the change.'),
        ...inboxErrorResponses,
        404: messageNotFoundResponse,
      },
    }),
    apiValidator('param', InboxMessageParams),
    async (context) => {
      const { messageId } = context.req.valid('param');
      const updated = await store.update({
        id: messageId,
        userId: context.var.notificationUserId,
        action: 'unread',
      });
      if (!updated) throw messageNotFound(context);
      return context.json({ data: updated });
    },
  );
}

export function notificationInAppDeleteMessageRoute(
  store: InAppStore,
  authenticate: MiddlewareHandler<AuthEnv>,
  path: string,
): Hono<InAppRouterEnv> {
  const router = new Hono<InAppRouterEnv>();

  return router.onError(inAppNotificationErrorHandler).delete(
    path,
    authenticate,
    requireInboxUser,
    describeRoute({
      tags,
      summary: 'Delete a message from the inbox',
      operationId: 'notificationInAppDeleteMessage',
      ...cliRoute({
        command: 'inbox delete',
        flags: { messageId: { name: 'message' } },
        confirm: 'Delete this message from the inbox?',
      }),
      description: inboxDescription,
      responses: {
        204: emptyResponse('The message was deleted.'),
        ...inboxErrorResponses,
        404: messageNotFoundResponse,
      },
    }),
    apiValidator('param', InboxMessageParams),
    async (context) => {
      const { messageId } = context.req.valid('param');
      const deleted = await store.update({
        id: messageId,
        userId: context.var.notificationUserId,
        action: 'delete',
      });
      if (!deleted) throw messageNotFound(context);
      return context.body(null, 204);
    },
  );
}

export function notificationInAppListMessagesRoute(
  store: InAppStore,
  authenticate: MiddlewareHandler<AuthEnv>,
  path: string,
): Hono<InAppRouterEnv> {
  const router = new Hono<InAppRouterEnv>();

  return router.onError(inAppNotificationErrorHandler).get(
    path,
    authenticate,
    requireInboxUser,
    describeRoute({
      tags,
      summary: 'List the messages in the inbox',
      operationId: 'notificationInAppListMessages',
      ...cliRoute({
        command: 'inbox list',
        flags: { pageSize: { name: 'limit' }, unreadOnly: { name: 'unread' } },
        columns: ['id', 'title', 'readAt', 'createdAt'],
      }),
      description:
        "The signed-in user's messages, newest first. `unreadOnly=true` lists only unread ones, `category` only those of a notification category. Pages by `pageToken`: pass `meta.nextPageToken` back unchanged; it is absent on the last page, and a token this list did not issue answers 400 `IN_APP_NOTIFICATION_INVALID_PAGE_TOKEN`.",
      responses: {
        200: listResponse(InboxMessageSchema),
        ...inboxErrorResponses,
        400: apiErrorResponse(
          400,
          'The `pageToken` was not issued by this list (`IN_APP_NOTIFICATION_INVALID_PAGE_TOKEN`).',
        ),
      },
    }),
    apiValidator('query', InboxListQuery),
    async (context) => {
      const { pageSize, pageToken, unreadOnly, category } =
        context.req.valid('query');
      const before =
        pageToken === undefined ? undefined : parsePageToken(pageToken);
      if (pageToken !== undefined && !before)
        throw inAppNotificationApiError(context, {
          status: 'INVALID_ARGUMENT',
          reason: 'IN_APP_NOTIFICATION_INVALID_PAGE_TOKEN',
          key: 'invalidPageToken',
          field: 'pageToken',
        });
      const rows = await store.list({
        userId: context.var.notificationUserId,
        unreadOnly: unreadOnly === 'true',
        ...(category ? { category } : {}),
        limit: pageSize + 1,
        before,
      });
      const data = rows.slice(0, pageSize);
      const last = data.at(-1);
      return context.json({
        data,
        meta:
          rows.length > pageSize && last
            ? { nextPageToken: encodePageToken(last) }
            : {},
      });
    },
  );
}

export function notificationInAppMarkAllMessagesReadRoute(
  store: InAppStore,
  authenticate: MiddlewareHandler<AuthEnv>,
  path: string,
): Hono<InAppRouterEnv> {
  const router = new Hono<InAppRouterEnv>();

  return router.onError(inAppNotificationErrorHandler).post(
    path,
    authenticate,
    requireInboxUser,
    describeRoute({
      tags,
      summary: 'Mark every message in the inbox read',
      operationId: 'notificationInAppMarkAllMessagesRead',
      ...cliRoute({ command: 'inbox mark-all-read' }),
      description: inboxDescription,
      responses: {
        200: dataResponse(InboxMarkAllReadSchema),
        ...inboxErrorResponses,
      },
    }),
    async (context) =>
      context.json({
        data: {
          updated: await store.markAllRead(context.var.notificationUserId),
        },
      }),
  );
}

export function notificationInAppCountUnreadMessagesRoute(
  store: InAppStore,
  authenticate: MiddlewareHandler<AuthEnv>,
  path: string,
): Hono<InAppRouterEnv> {
  const router = new Hono<InAppRouterEnv>();

  return router.onError(inAppNotificationErrorHandler).get(
    path,
    authenticate,
    requireInboxUser,
    describeRoute({
      tags,
      summary: 'Count the unread messages in the inbox',
      operationId: 'notificationInAppCountUnreadMessages',
      ...cliRoute({ command: 'inbox unread-count' }),
      description: `${inboxDescription} \`byCategory=true\` also counts each category.`,
      responses: {
        200: dataResponse(InboxUnreadCountSchema),
        ...inboxErrorResponses,
      },
    }),
    apiValidator('query', InboxUnreadCountQuery),
    async (context) => {
      const userId = context.var.notificationUserId;
      if (context.req.valid('query').byCategory !== 'true')
        return context.json({
          data: { count: await store.countUnread(userId) },
        });
      const categories = await store.countUnreadByCategory(userId);
      return context.json({
        data: {
          count: categories.reduce((total, item) => total + item.count, 0),
          categories,
        },
      });
    },
  );
}

export function notificationInAppMarkMessageReadRoute(
  store: InAppStore,
  authenticate: MiddlewareHandler<AuthEnv>,
  path: string,
): Hono<InAppRouterEnv> {
  const router = new Hono<InAppRouterEnv>();

  return router.onError(inAppNotificationErrorHandler).post(
    path,
    authenticate,
    requireInboxUser,
    describeRoute({
      tags,
      summary: 'Mark a message read',
      operationId: 'notificationInAppMarkMessageRead',
      description: inboxDescription,
      ...cliRoute({
        command: 'inbox mark-read',
        flags: { messageId: { name: 'message' } },
      }),
      responses: {
        200: dataResponse(InboxMessageSchema, 'The message after the change.'),
        ...inboxErrorResponses,
        404: messageNotFoundResponse,
      },
    }),
    apiValidator('param', InboxMessageParams),
    async (context) => {
      const { messageId } = context.req.valid('param');
      const updated = await store.update({
        id: messageId,
        userId: context.var.notificationUserId,
        action: 'read',
      });
      if (!updated) throw messageNotFound(context);
      return context.json({ data: updated });
    },
  );
}
