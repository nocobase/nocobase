import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

import { z } from 'zod';
import {
  errorHandler,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, UsageRangeQuery, caller } = adminRoutes;

/** GET /api/me/agents/usage/groups. */
const agentsPersonalListUsageGroups: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);

    return new Hono().onError(errorHandler).get(
      '/me/agents/usage/groups',
      agentsGuards(container).personal,
      describeRoute({
        tags,
        summary: 'Personal: List visible groups with run usage',
        operationId: 'agentsPersonalListUsageGroups',
        ...cliRoute(false),
        description: 'Usage attributable to the signed-in user only.',
        responses: {
          200: dataResponse(
            z.array(z.object({ id: z.string(), name: z.string() })),
          ),
          400: apiErrorResponse(
            400,
            'The UTC date range is invalid (INVALID_ARGUMENT).',
          ),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', UsageRangeQuery.clone()),
      async (context) => {
        const who = caller(context);
        return context.json({
          data: await services.reporting.usageGroups(
            { userId: who.userId, allRuns: false },
            context.req.valid('query'),
          ),
        });
      },
    );
  });

export default agentsPersonalListUsageGroups;
