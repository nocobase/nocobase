import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  listResponse,
} from '@nocobase/app-server/router';
import type { Hono } from 'hono';
import type {
  OrganizationRouteKit,
  OrganizationRouteEnv,
} from '../route-kit.js';
import { userId, userDepartmentSchema, listMeta } from '../routes/schemas.js';
import { requireUsers, userDepartments } from '../services/queries.js';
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
