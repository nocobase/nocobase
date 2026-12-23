import {
  apiErrorResponse,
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
  departmentId,
  memberSchema,
  departmentMemberMeta,
  liveDepartmentMemberMeta,
  includeDescendants,
  includePeopleTotal,
  searchQuery,
  page,
  pageSize,
} from '../routes/schemas.js';
import { listMembers } from '../services/queries.js';

export function listMembersRoute(
  kit: OrganizationRouteKit,
): Hono<OrganizationRouteEnv> {
  return kit.router.get(
    '/departments/:departmentId/members',
    kit.authorize('read'),
    kit.describe('ListMembers', 'read', {
      summary: 'List department members',
      responses: {
        200: listResponse(
          memberSchema,
          kit.live ? liveDepartmentMemberMeta : departmentMemberMeta,
        ),
        ...apiErrorResponses,
        ...{ 404: apiErrorResponse(404) },
      },
    }),
    apiValidator('param', kit.params({ departmentId })),
    apiValidator(
      'query',
      z.object({
        includeDescendants,
        // The number of all people comes from the current roster, so only the live organization offers it.
        ...(kit.live ? { includePeopleTotal } : {}),
        q: searchQuery.optional(),
        page,
        pageSize,
      }),
    ),
    async (context) => {
      const { departmentId } = context.req.valid('param');
      const { includePeopleTotal: total, ...query } =
        context.req.valid('query');
      return context.json(
        await kit.read(context, (model, connection) =>
          listMembers(model, kit.users(connection), departmentId, {
            ...query,
            includePeopleTotal: kit.live && total === true,
          }),
        ),
      );
    },
  );
}
