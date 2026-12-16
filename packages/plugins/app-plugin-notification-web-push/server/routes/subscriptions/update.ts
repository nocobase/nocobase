import { requireSignInSession } from '@nocobase/app-plugin-api-keys/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  defineApiRoutes,
  apiValidator,
  dataResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  Device,
  Id,
  Changed,
  webPushServiceToken,
  webPushErrorHandler,
  noStore,
  owner,
  describe,
} from '@nocobase/app-plugin-notification-web-push/server/route-kit/subscriptions';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { type AppApiRouteContribution } from '@nocobase/app-server/router';
/** `PATCH /api/webPush/subscriptions/:id`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const router = new Hono();

    const service = () => app.container.resolve(webPushServiceToken);
    return router
      .onError(webPushErrorHandler)
      .patch(
        '/webPush/subscriptions/:id',
        noStore,
        app.container.resolve(authenticationToken).required(),
        requireSignInSession(),
        describe(
          'session',
          'webPushUpdatePushSubscription',
          'Enable or disable the caller’s device',
          dataResponse(Device),
          [404],
        ),
        apiValidator('param', Id),
        apiValidator('json', Changed),
        async (context) => {
          const device = await service().subscriptions.update(
            owner(context),
            context.req.valid('param').id,
            context.req.valid('json').enabled,
          );
          return context.json({ data: device });
        },
      );
  });
export default route;
