import {
  type InAppStore,
  inAppNotificationStoreToken,
} from '@nocobase/app-plugin-notification-in-app/server/route-kit/messages';
import { type AuthEnv } from '@nocobase/app-plugin-authentication';
import {
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono, type MiddlewareHandler } from 'hono';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  inAppNotificationErrorHandler,
  InboxMarkAllReadSchema,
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
