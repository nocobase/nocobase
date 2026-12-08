import {
  type InAppStore,
  inAppNotificationStoreToken,
} from '@nocobase/app-plugin-notification-in-app/server/route-kit/messages';
import { type AuthEnv } from '@nocobase/app-plugin-authentication';
import {
  apiValidator,
  cliRoute,
  describeRoute,
  emptyResponse,
} from '@nocobase/app-server/router';
import { Hono, type MiddlewareHandler } from 'hono';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  inAppNotificationErrorHandler,
  InboxMessageParams,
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
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>(({ container }) =>
    new Hono().route(
      '/',
      notificationInAppDeleteMessageRoute(
        container.resolve(inAppNotificationStoreToken),
        container.resolve(authenticationToken).required(),
        '/notificationInApp/messages/:messageId',
      ),
    ),
  );
export default route;
