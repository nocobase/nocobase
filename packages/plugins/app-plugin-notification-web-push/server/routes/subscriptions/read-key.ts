import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { defineApiRoutes, dataResponse } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { z } from 'zod';
import {
  type PushConfig,
  vapidKeys,
  webPushServiceToken,
  webPushErrorHandler,
  noStore,
  describe,
} from '@nocobase/app-plugin-notification-web-push/server/route-kit/subscriptions';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { type AppApiRouteContribution } from '@nocobase/app-server/router';
/** `GET /api/webPush/key`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const router = new Hono();

    const service = () => app.container.resolve(webPushServiceToken);
    return router
      .onError(webPushErrorHandler)
      .get(
        '/webPush/key',
        noStore,
        app.container.resolve(authenticationToken).required(),
        describe(
          'read',
          'webPushReadPushKey',
          'Read the Web Push public key',
          dataResponse(z.object({ publicKey: z.string().nullable() })),
        ),
        (context) => {
          const config = app.config.get<PushConfig>('push');
          return context.json({
            data: {
              publicKey:
                config?.privateKey && service().subscriptions.ready
                  ? vapidKeys(config.privateKey).publicKey
                  : null,
            },
          });
        },
      );
  });
export default route;
