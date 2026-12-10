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
  pageMeta,
  includeDescendants,
  searchQuery,
  page,
  pageSize,
  listMembers,
  type OrganizationRouteKit,
  type OrganizationRouteEnv,
} from '@nocobase/app-plugin-organization/server/route-kit';

export function listMembersRoute(
  kit: OrganizationRouteKit,
): Hono<OrganizationRouteEnv> {
  return kit.router.get(
    '/departments/:departmentId/members',
    kit.authorize('read'),
    kit.describe('ListMembers', 'read', {
      summary: 'List department members',
      responses: {
        200: listResponse(memberSchema, pageMeta),
        ...apiErrorResponses,
        ...{ 404: apiErrorResponse(404) },
      },
    }),
    apiValidator('param', kit.params({ departmentId })),
    apiValidator(
      'query',
      z.object({
        includeDescendants,
        q: searchQuery.optional(),
        page,
        pageSize,
      }),
    ),
    async (context) => {
      const { departmentId } = context.req.valid('param');
      const query = context.req.valid('query');
      return context.json(
        await kit.read(context, (model, connection) =>
          listMembers(model, connection, departmentId, query),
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
