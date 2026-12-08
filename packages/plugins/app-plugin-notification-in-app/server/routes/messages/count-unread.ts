import {
  type InAppStore,
  inAppNotificationStoreToken,
} from '@nocobase/app-plugin-notification-in-app/server/route-kit/messages';
import { type AuthEnv } from '@nocobase/app-plugin-authentication';
import {
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono, type MiddlewareHandler } from 'hono';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  inAppNotificationErrorHandler,
  InboxUnreadCountQuery,
  InboxUnreadCountSchema,
  tags,
  inboxDescription,
  inboxErrorResponses,
  type InAppRouterEnv,
  requireInboxUser,
} from '@nocobase/app-plugin-notification-in-app/server/route-kit/messages';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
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
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>(({ container }) =>
    new Hono().route(
      '/',
      notificationInAppCountUnreadMessagesRoute(
        container.resolve(inAppNotificationStoreToken),
        container.resolve(authenticationToken).required(),
        '/notificationInApp/messages/unreadCount',
      ),
    ),
  );
export default route;
