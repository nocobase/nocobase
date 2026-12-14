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

import {
  errorHandler,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, ModelUsageReportSchema, UsageRangeQuery, caller } = adminRoutes;

/** GET /api/me/agents/usage/models. */
const agentsPersonalGetModelUsage: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);

    return new Hono().onError(errorHandler).get(
      '/me/agents/usage/models',
      agentsGuards(container).personal,
      describeRoute({
        tags,
        summary: 'Personal: Get the model usage outside runs',
        operationId: 'agentsPersonalGetModelUsage',
        ...cliRoute(false),
        description: 'Usage attributable to the signed-in user only.',
        responses: {
          200: dataResponse(ModelUsageReportSchema.clone()),
          400: apiErrorResponse(
            400,
            '`from` or `to` is not a date, they are out of order, or they span more than 366 days (`INVALID_ARGUMENT`).',
          ),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', UsageRangeQuery.clone()),
      async (context) => {
        const who = caller(context);
        const range = Object.fromEntries(
          Object.entries(context.req.valid('query')).filter(
            ([, value]) => value,
          ),
        );
        return context.json({
          data: await services.reporting.modelUsage(
            {
              userId: who.userId,
              allRuns: false,
            },
            range,
          ),
        });
      },
    );
  });

export default agentsPersonalGetModelUsage;
