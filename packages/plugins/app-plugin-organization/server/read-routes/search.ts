import {
  apiErrorResponses,
  apiValidator,
  dataResponse,
} from '@nocobase/app-server/router';
import type { Hono } from 'hono';
import { z } from 'zod';
import type {
  OrganizationRouteKit,
  OrganizationRouteEnv,
} from '../route-kit.js';
import { searchQuery, searchSchema } from '../routes/schemas.js';
import { searchOrganization } from '../services/queries.js';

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
