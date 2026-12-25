import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  defineApiRoutes,
  type AppApiRouteContribution,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  createOrganizationRouteKit,
  userId,
  userDepartmentSchema,
  listMeta,
  requireUsers,
  userDepartments,
  type OrganizationRouteKit,
  type OrganizationRouteEnv,
} from '@nocobase/app-plugin-organization/server/route-kit/core';
import { OrganizationIndex } from '@nocobase/app-plugin-organization/shared';

export function listUserDepartmentsRoute(
  kit: OrganizationRouteKit,
): Hono<OrganizationRouteEnv> {
  return kit.router.get(
    '/users/:userId/departments',
    kit.authorize('read'),
    kit.describe('ListUserDepartments', 'read', {
      summary: 'List a user’s departments',
      responses: {
        200: listResponse(userDepartmentSchema, listMeta),
        ...apiErrorResponses,
        ...{ 404: apiErrorResponse(404) },
      },
    }),
    apiValidator('param', kit.params({ userId })),
    async (context) => {
      const { userId } = context.req.valid('param');
      const data = await kit.read(context, async (model, connection) => {
        await requireUsers(kit.users(connection), [userId]);
        return userDepartments(new OrganizationIndex(model), userId);
      });
      return context.json({ data, meta: { total: data.length } });
    },
  );
}

const contribution: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) =>
    new Hono().route(
      '/organization',
      listUserDepartmentsRoute(createOrganizationRouteKit(app)),
    ),
  );
export default contribution;
