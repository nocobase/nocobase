import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  apiValidator,
  defineApiRoutes,
  type AppApiRouteContribution,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { z } from 'zod';
import {
  createOrganizationRouteKit,
  departmentViewSchema,
  listMeta,
  includeRevoked,
  listDepartments,
  type OrganizationRouteKit,
  type OrganizationRouteEnv,
} from '@nocobase/app-plugin-organization/server/route-kit/core';

export function listDepartmentsRoute(
  kit: OrganizationRouteKit,
): Hono<OrganizationRouteEnv> {
  return kit.router.get(
    '/departments',
    kit.authorize('read'),
    kit.describe('ListDepartments', 'read', {
      summary: 'List departments',
      responses: {
        200: listResponse(departmentViewSchema, listMeta),
        ...apiErrorResponses,
        ...{},
      },
    }),
    apiValidator('param', kit.params({})),
    apiValidator('query', z.object({ includeRevoked })),
    async (context) => {
      const { includeRevoked } = context.req.valid('query');
      const data = await kit.read(context, (model, connection) =>
        listDepartments(model, kit.users(connection), includeRevoked),
      );
      return context.json({ data, meta: { total: data.length } });
    },
  );
}

const contribution: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) =>
    new Hono().route(
      '/organization',
      listDepartmentsRoute(createOrganizationRouteKit(app)),
    ),
  );
export default contribution;
