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
  InboxMessageParams,
  InboxMessageSchema,
  tags,
  inboxDescription,
  inboxErrorResponses,
  messageNotFoundResponse,
  type InAppRouterEnv,
  messageNotFound,
  requireInboxUser,
} from '@nocobase/app-plugin-notification-in-app/server/route-kit/messages';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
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
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>(({ container }) =>
    new Hono().route(
      '/',
      notificationInAppMarkMessageUnreadRoute(
        container.resolve(inAppNotificationStoreToken),
        container.resolve(authenticationToken).required(),
        '/notificationInApp/messages/:messageId/markUnread',
      ),
    ),
  );
export default route;
