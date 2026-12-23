import {
  apiErrorResponses,
  apiValidator,
  listResponse,
} from '@nocobase/app-server/router';
import type { Hono } from 'hono';
import { z } from 'zod';
import type {
  OrganizationRouteKit,
  OrganizationRouteEnv,
} from '../route-kit.js';
import {
  departmentViewSchema,
  listMeta,
  includeRevoked,
} from '../routes/schemas.js';
import { listDepartments } from '../services/queries.js';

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
