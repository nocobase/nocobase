import { z } from 'zod';

import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  apiValidator,
  cliRoute,
  defineApiRoutes,
  describeRoute,
  dataResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';
import { requireSignIn } from '@nocobase/app-plugin-users/server/route-kit';
import { Hono } from 'hono';
import {
  NamesQuery,
  DepartmentNameSchema,
  departmentNames,
} from '@nocobase/app-plugin-department/server/picker-kit';

const departmentListDepartmentNames: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) =>
    new Hono().get(
      '/departments/names',
      requireSignIn(container, { scopedKeys: false }),
      describeRoute({
        tags: ['Department'],
        operationId: 'departmentListDepartmentNames',
        summary: 'Look up current and historical department names',
        description:
          'Requires a signed-in session or an unrestricted personal API key. No department management permission is required.',
        security: [{ cookieAuth: [] }, { apiKeyAuth: [] }],
        ...cliRoute(false),
        'x-agent-read-opt-out':
          'Returns department picker data for signed-in people. Agents use the department read API.',
        responses: {
          200: dataResponse(z.array(DepartmentNameSchema)),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', NamesQuery),
      async (c) => {
        const db = container.resolve(databaseManagerToken).connection();
        const data = await departmentNames(
          db,
          c.req.valid('query').ids.split(','),
        );
        return c.json({ data });
      },
    ),
  );
export default departmentListDepartmentNames;
