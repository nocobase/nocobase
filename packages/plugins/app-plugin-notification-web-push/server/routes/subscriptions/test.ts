import { requireSignInSession } from '@nocobase/app-plugin-api-keys/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  defineApiRoutes,
  apiValidator,
  dataResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  Id,
  Done,
  type PushConfig,
  PushError,
  webPushServiceToken,
  webPushErrorHandler,
  noStore,
  owner,
  describe,
} from '@nocobase/app-plugin-notification-web-push/server/route-kit/subscriptions';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { type AppApiRouteContribution } from '@nocobase/app-server/router';
/** `POST /api/webPush/subscriptions/:id/test`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const router = new Hono();

    const service = () => app.container.resolve(webPushServiceToken);
    return router
      .onError(webPushErrorHandler)
      .post(
        '/webPush/subscriptions/:id/test',
        noStore,
        app.container.resolve(authenticationToken).required(),
        requireSignInSession(),
        describe(
          'session',
          'webPushTestPushSubscription',
          'Submit a test notification to the push service for the caller’s device',
          dataResponse(Done),
          [404, 429, 503],
          202,
          'Invalid device ID, expired or removed subscription, or VAPID credentials rejected by the push service.',
        ),
        apiValidator('param', Id),
        async (context) => {
          const userId = owner(context);
          if (
            !app.config.get<PushConfig>('push')?.privateKey ||
            !service().subscriptions.ready
          )
            throw new PushError('unavailable');
          await service().test(userId, context.req.valid('param').id);
          return context.json({ data: { ok: true } }, 202);
        },
      );
  });
export default route;
