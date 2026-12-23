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
import { z } from 'zod';
import {
  createOrganizationRouteKit,
  departmentId,
  memberSchema,
  departmentMemberMeta,
  liveDepartmentMemberMeta,
  includeDescendants,
  includePeopleTotal,
  searchQuery,
  page,
  pageSize,
  listMembers,
  type OrganizationRouteKit,
  type OrganizationRouteEnv,
} from '@nocobase/app-plugin-organization/server/route-kit/core';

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

const contribution: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) =>
    new Hono().route(
      '/organization',
      listMembersRoute(createOrganizationRouteKit(app)),
    ),
  );
export default contribution;
