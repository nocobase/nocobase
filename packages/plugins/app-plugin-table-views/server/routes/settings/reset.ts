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
/** `DELETE /api/tableViewSettings`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { openTable, requireCustomize, mutate } = tableViewRouteServices(app);
    const router = new Hono<Env>();

    const auth = app.container.resolve(authenticationToken);
    const authz = app.container.resolve(authorizationToken);
    router.onError(apiErrorHandler).delete(
      '/tableViewSettings',
      auth.required({ scopedKeys: true }),
      authz.middleware(),
      bodyLimit({ maxSize: 64 * 1024 }),
      describeRoute({
        tags: ['TableViews'],
        operationId: 'tableViewsResetSettings',
        ...ACTIONS.customize,
        summary: "Clear the signed-in person's table settings",
        description:
          "Requires an Idempotency-Key, access to the table and its customize permission. Deletes the requester's settings, so the table's default applies to them again. Answers the deleted settings, or null when there were none.",
        responses: { 200: dataResponse(ViewSchema.nullable()), ...errors },
      }),
      apiValidator('header', Header),
      apiValidator('query', TableQuery),
      async (c) => {
        const { table: key } = c.req.valid('query');
        const userId = String(c.var.auth!.user.id);
        return mutate<TableView | null>(
          c,
          `tableViewSettings/${key}/reset`,
          { table: key },
          async () => {
            const table = await openTable(c, key);
            await requireCustomize(c, table);
          },
          (s) => s.resetSettings(key, userId),
        );
      },
    );
    return new Hono().route('/', router);
  });

export default route;
