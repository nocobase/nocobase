import {
  authenticationToken,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication';
import {
  inAppNotificationErrorHandler,
  InboxUnreadCountQuery,
  InboxUnreadCountSchema,
  inboxDescription,
  inboxErrorResponses,
  requireInboxUser,
  tags,
  inAppNotificationStoreToken,
  type InAppRouterEnv,
  type InAppStore,
} from '@nocobase/app-plugin-notification-in-app/server/route-kit/messages';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiValidator,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono, type MiddlewareHandler } from 'hono';

/** Build the endpoint for the plugin and its standalone router. */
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
