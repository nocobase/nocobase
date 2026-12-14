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

/** GET /api/settings/agents/usage/groups. */
const agentsListUsageGroups: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { usageOfAll } = adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).get(
      '/settings/agents/usage/groups',
      agentsGuards(container).settings('agents.prices', 'read'),
      describeRoute({
        tags,
        summary: 'List visible groups with run usage',
        operationId: 'agentsListUsageGroups',
        ...cliRoute(false),
        description:
          'The filter options for the usage report. Lists the caller’s visible groups with run usage in the selected UTC date range, using the same run permissions as the report.',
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
      apiValidator('query', UsageRangeQuery),
      async (context) => {
        const who = caller(context);
        return context.json({
          data: await services.reporting.usageGroups(
            { userId: who.userId, allRuns: await usageOfAll(who) },
            context.req.valid('query'),
          ),
        });
      },
    );
  });

export default agentsListUsageGroups;
