import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import {
  apiErrorHandler,
  apiValidator,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import {
  SettingsSchema,
  TableQuery,
  type Env,
  ACTIONS,
  errors,
  tableViewRouteServices,
} from '@nocobase/app-plugin-table-views/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
/** `GET /api/tableViewSettings`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { service, openTable, readerOf } = tableViewRouteServices(app);
    const router = new Hono<Env>();

    const auth = app.container.resolve(authenticationToken);
    const authz = app.container.resolve(authorizationToken);
    router.onError(apiErrorHandler).get(
      '/tableViewSettings',
      auth.required({ scopedKeys: true }),
      authz.middleware(),
      bodyLimit({ maxSize: 64 * 1024 }),
      describeRoute({
        tags: ['TableViews'],
        operationId: 'tableViewsGetSettings',
        ...ACTIONS.read,
        summary: "Read the signed-in person's table settings",
        description:
          "Requires authentication and access to the table. Returns the requester's own table settings, the setting made everyone's default, and whether they may change their settings (customize) and everyone's default (publish).",
        responses: { 200: dataResponse(SettingsSchema), ...errors },
      }),
      apiValidator('query', TableQuery),
      async (c) => {
        const table = await openTable(c, c.req.valid('query').table);
        const reader = readerOf(c);
        const [canCustomize, canPublish] = await Promise.all([
          table.access.canCustomize(reader),
          table.access.canPublish(reader),
        ]);
        return c.json({
          data: await service().settings(table.source, reader.userId, {
            canCustomize,
            canPublish,
          }),
        });
      },
    );
    return new Hono().route('/', router);
  });

export default route;
