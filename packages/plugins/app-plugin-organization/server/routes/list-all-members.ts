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
  memberSchema,
  allMemberMeta,
  searchQuery,
  page,
  pageSize,
  listAllMembers,
  type OrganizationRouteKit,
  type OrganizationRouteEnv,
} from '@nocobase/app-plugin-organization/server/route-kit/core';

/** Every current person account with their departments, for the "All people" view and the people picker. */
export function listAllMembersRoute(
  kit: OrganizationRouteKit,
): Hono<OrganizationRouteEnv> {
  return kit.router.get(
    '/members',
    kit.authorize('read'),
    kit.describe('ListAllMembers', 'read', {
      summary: 'List all people with their departments',
      description:
        'Lists every current person account by name, including people without a department. `meta.counts` gives the totals for all people and for people without a department.',
      responses: {
        200: listResponse(memberSchema, allMemberMeta),
        ...apiErrorResponses,
      },
    }),
    apiValidator(
      'query',
      z.object({
        q: searchQuery.optional(),
        unassigned: z
          .enum(['true', 'false'])
          .optional()
          .transform((value) => value === 'true')
          .meta({
            description:
              'Only people without any department. Defaults to false.',
          }),
        page,
        pageSize,
      }),
    ),
    async (context) => {
      const query = context.req.valid('query');
      return context.json(
        await kit.read(context, (model, connection) =>
          listAllMembers(model, kit.users(connection), query),
        ),
      );
    },
  );
}

const contribution: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) =>
    new Hono().route(
      '/organization',
      listAllMembersRoute(createOrganizationRouteKit(app)),
    ),
  );
export default contribution;
