import {
  authenticationToken,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication';
import {
  inAppNotificationErrorHandler,
  InboxMarkAllReadSchema,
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
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono, type MiddlewareHandler } from 'hono';

/** Build the endpoint for the plugin and its standalone router. */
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

const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>(({ container }) =>
    new Hono().route(
      '/',
      notificationInAppMarkAllMessagesReadRoute(
        container.resolve(inAppNotificationStoreToken),
        container.resolve(authenticationToken).required(),
        '/notificationInApp/messages/markAllRead',
      ),
    ),
  );
export default route;
