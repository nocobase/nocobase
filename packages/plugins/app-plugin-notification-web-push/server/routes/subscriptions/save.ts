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
  type PushConfig,
  SubscriptionInput,
  PushError,
  webPushServiceToken,
  webPushErrorHandler,
  noStore,
  owner,
  describe,
} from '@nocobase/app-plugin-notification-web-push/server/route-kit/subscriptions';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { type AppApiRouteContribution } from '@nocobase/app-server/router';
/** `POST /api/webPush/subscriptions`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const router = new Hono();

    const service = () => app.container.resolve(webPushServiceToken);
    return router
      .onError(webPushErrorHandler)
      .post(
        '/webPush/subscriptions',
        noStore,
        app.container.resolve(authenticationToken).required(),
        requireSignInSession(),
        describe(
          'session',
          'webPushSavePushSubscription',
          'Subscribe this browser for the caller',
          dataResponse(Device),
          [400, 403, 404, 409, 503],
        ),
        apiValidator('json', SubscriptionInput),
        async (context) => {
          if (!app.config.get<PushConfig>('push')?.privateKey)
            throw new PushError('unavailable');
          const device = await service().subscribe(
            owner(context),
            context.req.valid('json'),
          );
          return context.json({ data: device });
        },
      );
  });
export default route;
