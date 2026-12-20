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
  MyQuery,
  MyDepartmentSchema,
  myDepartments,
} from '@nocobase/app-plugin-department/server/picker-kit';

const departmentGetMyDepartments: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) =>
    new Hono().get(
      '/departments/me',
      requireSignIn(container, { scopedKeys: false }),
      describeRoute({
        tags: ['Department'],
        operationId: 'departmentGetMyDepartments',
        summary: 'List your current department assignments',
        description:
          'Requires a signed-in session or an unrestricted personal API key. No department management permission is required.',
        security: [{ cookieAuth: [] }, { apiKeyAuth: [] }],
        ...cliRoute(false),
        'x-agent-read-opt-out':
          'Returns department picker data for signed-in people. Agents use the department read API.',
        responses: {
          200: dataResponse(z.array(MyDepartmentSchema)),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', MyQuery),
      async (c) => {
        const db = container.resolve(databaseManagerToken).connection();
        const data = await myDepartments(
          db,
          c.get('authz').identity.principal.id,
        );
        return c.json({ data });
      },
    ),
  );
export default departmentGetMyDepartments;
