import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  apiValidator,
  cliRoute,
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';
import { requireSignIn } from '@nocobase/app-plugin-users/server/route-kit';
import { Hono } from 'hono';
import {
  OptionsQuery,
  DepartmentOptionSchema,
  OptionsMeta,
  departmentErrorHandler,
  departmentOptions,
  departmentSourcesToken,
} from '@nocobase/app-plugin-department/server/picker-kit';

const departmentListDepartmentOptions: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) =>
    new Hono().onError(departmentErrorHandler).get(
      '/departments/options',
      requireSignIn(container, { scopedKeys: false }),
      describeRoute({
        tags: ['Department'],
        operationId: 'departmentListDepartmentOptions',
        summary: 'List available departments and their ancestors',
        description:
          'Requires a signed-in session or an unrestricted personal API key. No department management permission is required.',
        security: [{ cookieAuth: [] }, { apiKeyAuth: [] }],
        ...cliRoute(false),
        'x-agent-read-opt-out':
          'Returns department picker data for signed-in people. Agents use the department read API.',
        responses: {
          200: listResponse(DepartmentOptionSchema, OptionsMeta),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', OptionsQuery),
      async (c) => {
        const db = container.resolve(databaseManagerToken).connection();
        const { source, search } = c.req.valid('query');
        const data = await departmentOptions(
          db,
          container.resolve(departmentSourcesToken),
          c.get('authz').identity.principal.id,
          source,
          search,
        );
        return c.json({ data, meta: { total: data.length } });
      },
    ),
  );
export default departmentListDepartmentOptions;
