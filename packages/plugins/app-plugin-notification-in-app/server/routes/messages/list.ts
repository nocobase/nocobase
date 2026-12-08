import {
  type InAppStore,
  inAppNotificationStoreToken,
} from '@nocobase/app-plugin-notification-in-app/server/route-kit/messages';
import { type AuthEnv } from '@nocobase/app-plugin-authentication';
import {
  apiErrorResponse,
  apiValidator,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono, type MiddlewareHandler } from 'hono';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  inAppNotificationApiError,
  inAppNotificationErrorHandler,
  InboxListQuery,
  InboxMessageSchema,
  tags,
  inboxErrorResponses,
  type InAppRouterEnv,
  encodePageToken,
  parsePageToken,
  requireInboxUser,
} from '@nocobase/app-plugin-notification-in-app/server/route-kit/messages';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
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
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>(({ container }) =>
    new Hono().route(
      '/',
      notificationInAppListMessagesRoute(
        container.resolve(inAppNotificationStoreToken),
        container.resolve(authenticationToken).required(),
        '/notificationInApp/messages',
      ),
    ),
  );
export default route;
