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
/** `PUT /api/tableViewDefaults`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { openTable, requirePublish, checkConfig, mutate } =
      tableViewRouteServices(app);
    const router = new Hono<Env>();

    const auth = app.container.resolve(authenticationToken);
    const authz = app.container.resolve(authorizationToken);
    router.onError(apiErrorHandler).put(
      '/tableViewDefaults',
      auth.required({ scopedKeys: true }),
      authz.middleware(),
      bodyLimit({ maxSize: 64 * 1024 }),
      describeRoute({
        tags: ['TableViews'],
        operationId: 'tableViewsSaveDefault',
        ...ACTIONS.publish,
        summary: "Make a setting everyone's default on a table",
        description:
          'Requires an Idempotency-Key, access to the table and its publish permission. Everyone without settings of their own then opens the table with this configuration; people with their own settings are not affected. A table has at most one such default; saving again replaces it.',
        responses: { 200: dataResponse(ViewSchema), ...errors },
      }),
      apiValidator('header', Header),
      apiValidator('json', SettingsInput),
      async (c) => {
        const input = c.req.valid('json');
        return mutate(
          c,
          `tableViewDefaults/${input.table}/save`,
          input,
          async () => {
            const table = await openTable(c, input.table);
            await requirePublish(c, table);
            checkConfig(table, input.config);
          },
          (s) => s.saveTableDefault(input.table, input.config),
        );
      },
    );
    return new Hono().route('/', router);
  });

export default route;
