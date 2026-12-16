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
  Header,
  SettingsInput,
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
/** `PUT /api/tableViewSettings`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { openTable, requireCustomize, checkConfig, mutate } =
      tableViewRouteServices(app);
    const router = new Hono<Env>();

    const auth = app.container.resolve(authenticationToken);
    const authz = app.container.resolve(authorizationToken);
    router.onError(apiErrorHandler).put(
      '/tableViewSettings',
      auth.required({ scopedKeys: true }),
      authz.middleware(),
      bodyLimit({ maxSize: 64 * 1024 }),
      describeRoute({
        tags: ['TableViews'],
        operationId: 'tableViewsSaveSettings',
        ...ACTIONS.customize,
        summary: "Save the signed-in person's table settings",
        description:
          "Requires an Idempotency-Key, access to the table and its customize permission. Creates or replaces the requester's one set of settings of the table (columns, widths, frozen columns, sort, default conditions, row height and rows per page); nobody else is affected. Conditions and sort must be on the table's allow list.",
        responses: { 200: dataResponse(ViewSchema), ...errors },
      }),
      apiValidator('header', Header),
      apiValidator('json', SettingsInput),
      async (c) => {
        const input = c.req.valid('json');
        const userId = String(c.var.auth!.user.id);
        return mutate(
          c,
          `tableViewSettings/${input.table}/save`,
          input,
          async () => {
            const table = await openTable(c, input.table);
            await requireCustomize(c, table);
            checkConfig(table, input.config);
          },
          (s) => s.saveSettings(input.table, userId, input.config),
        );
      },
    );
    return new Hono().route('/', router);
  });

export default route;
