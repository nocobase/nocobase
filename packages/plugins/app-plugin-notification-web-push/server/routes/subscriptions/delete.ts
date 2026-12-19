import { requireSignInSession } from '@nocobase/app-plugin-api-keys/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  defineApiRoutes,
  apiValidator,
  emptyResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  Id,
  PushError,
  webPushServiceToken,
  webPushErrorHandler,
  noStore,
  owner,
  describe,
} from '@nocobase/app-plugin-notification-web-push/server/route-kit/subscriptions';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { type AppApiRouteContribution } from '@nocobase/app-server/router';
/** `DELETE /api/webPush/subscriptions/:id`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const router = new Hono();

    const service = () => app.container.resolve(webPushServiceToken);
    return router
      .onError(webPushErrorHandler)
      .delete(
        '/webPush/subscriptions/:id',
        noStore,
        app.container.resolve(authenticationToken).required(),
        requireSignInSession(),
        describe(
          'session',
          'webPushDeletePushSubscription',
          'Remove the caller’s device',
          emptyResponse(),
          [404],
          204,
        ),
        apiValidator('param', Id),
        async (context) => {
          const removed = await service().subscriptions.remove(
            owner(context),
            context.req.valid('param').id,
          );
          if (!removed) throw new PushError('missing');
          return context.body(null, 204);
        },
      );
  });
export default route;
