import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { z } from 'zod';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, UserRefSchema, decodePageToken, encodePageToken } = adminRoutes;
const querySchema = z.object({
  id: z.string().min(1).optional(),
  q: z.string().trim().optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
  pageToken: z.string().optional(),
});
const position = z.object({ offset: z.number().int().nonnegative() });

/** GET /api/agents/users. */
const agentsListUsers: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { can } = adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).get(
      '/agents/users',
      agentsGuards(container).personOrScopedKey,
      can('agents.agents', 'read'),
      describeRoute({
        tags,
        summary: 'List the people agents can be given to',
        operationId: 'agentsListUsers',
        // UI-only: the people picker.
        ...cliRoute(false),
        description:
          'Active people for pickers. Supply pageSize for pages, q to search names or id to resolve a selection. Without parameters returns the full list. Needs `agents.agents` read.',
        responses: { 200: listResponse(UserRefSchema), ...apiErrorResponses },
      }),
      apiValidator('query', querySchema),
      async (context) => {
        const { q, id, pageToken, pageSize } = context.req.valid('query');
        const conn = services.tx.read();
        if (
          q !== undefined ||
          id !== undefined ||
          pageSize !== undefined ||
          pageToken !== undefined
        ) {
          const limit = pageSize ?? 25;
          const offset =
            pageToken === undefined
              ? 0
              : decodePageToken(pageToken, position).offset;
          const rows = await services.people.search(conn, {
            ...(q ? { q } : {}),
            ...(id ? { id } : {}),
            offset,
            limit: limit + 1,
          });
          return context.json({
            data: rows.slice(0, limit),
            meta:
              rows.length > limit
                ? { nextPageToken: encodePageToken({ offset: offset + limit }) }
                : {},
          });
        }
        const data = await services.people.list(conn);
        return context.json({ data, meta: { total: data.length } });
      },
    );
  });

export default agentsListUsers;
