import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { defineApiRoutes, listResponse } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { z } from 'zod';
import {
  Device,
  webPushServiceToken,
  webPushErrorHandler,
  noStore,
  owner,
  describe,
} from '@nocobase/app-plugin-notification-web-push/server/route-kit/subscriptions';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { type AppApiRouteContribution } from '@nocobase/app-server/router';
/** `GET /api/webPush/subscriptions`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const router = new Hono();

    const service = () => app.container.resolve(webPushServiceToken);
    return router
      .onError(webPushErrorHandler)
      .get(
        '/webPush/subscriptions',
        noStore,
        app.container.resolve(authenticationToken).required(),
        describe(
          'read',
          'webPushListPushSubscriptions',
          'List the caller’s subscribed devices',
          listResponse(
            Device,
            z.object({ total: z.number().int().nonnegative() }),
          ),
        ),
        async (context) => {
          const data = await service().subscriptions.list(owner(context));
          return context.json({ data, meta: { total: data.length } });
        },
      );
  });
export default route;
