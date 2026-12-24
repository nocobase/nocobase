import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  apiValidator,
  defineApiRoutes,
  type AppApiRouteContribution,
  dataResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { z } from 'zod';
import {
  createOrganizationRouteKit,
  searchQuery,
  searchSchema,
  searchOrganization,
  type OrganizationRouteKit,
  type OrganizationRouteEnv,
} from '@nocobase/app-plugin-organization/server/route-kit/core';

export function searchRoute(
  kit: OrganizationRouteKit,
): Hono<OrganizationRouteEnv> {
  return kit.router.get(
    '/search',
    kit.authorize('read'),
    kit.describe('Search', 'read', {
      summary: 'Search departments and users',
      responses: {
        200: dataResponse(searchSchema),
        ...apiErrorResponses,
        ...{},
      },
    }),
    apiValidator('param', kit.params({})),
    apiValidator('query', z.object({ q: searchQuery })),
    async (context) => {
      const { q } = context.req.valid('query');
      const data = await kit.read(context, (model, connection) =>
        searchOrganization(model, kit.users(connection), q),
      );
      return context.json({ data });
    },
  );
}

const contribution: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) =>
    new Hono().route(
      '/organization',
      searchRoute(createOrganizationRouteKit(app)),
    ),
  );
export default contribution;
