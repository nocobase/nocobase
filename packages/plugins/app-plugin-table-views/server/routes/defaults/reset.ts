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
  type TableView,
  Header,
  TableQuery,
  ViewSchema,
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
/** `DELETE /api/tableViewDefaults`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { openTable, requirePublish, mutate } = tableViewRouteServices(app);
    const router = new Hono<Env>();

    const auth = app.container.resolve(authenticationToken);
    const authz = app.container.resolve(authorizationToken);
    router.onError(apiErrorHandler).delete(
      '/tableViewDefaults',
      auth.required({ scopedKeys: true }),
      authz.middleware(),
      bodyLimit({ maxSize: 64 * 1024 }),
      describeRoute({
        tags: ['TableViews'],
        operationId: 'tableViewsResetDefault',
        ...ACTIONS.publish,
        summary: "Restore the table's own default",
        description:
          "Requires an Idempotency-Key, access to the table and its publish permission. Deletes the setting made everyone's default, so people without settings of their own see the table as the application defines it. Answers the deleted default, or null when there was none.",
        responses: { 200: dataResponse(ViewSchema.nullable()), ...errors },
      }),
      apiValidator('header', Header),
      apiValidator('query', TableQuery),
      async (c) => {
        const { table: key } = c.req.valid('query');
        return mutate<TableView | null>(
          c,
          `tableViewDefaults/${key}/reset`,
          { table: key },
          async () => {
            const table = await openTable(c, key);
            await requirePublish(c, table);
          },
          (s) => s.resetTableDefault(key),
        );
      },
    );
    return new Hono().route('/', router);
  });

export default route;
