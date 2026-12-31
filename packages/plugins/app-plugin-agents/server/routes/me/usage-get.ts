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
const { tags, UsageReportSchema, UsageQuerySchema, caller } = adminRoutes;

/** GET /api/me/agents/usage. */
const agentsPersonalGetUsage: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);

    return new Hono().onError(errorHandler).get(
      '/me/agents/usage',
      agentsGuards(container).personal,
      describeRoute({
        tags,
        summary: 'Personal: Get the usage report',
        operationId: 'agentsPersonalGetUsage',
        ...cliRoute(false),
        description: 'Usage attributable to the signed-in user only.',
        responses: {
          200: dataResponse(UsageReportSchema.clone()),
          400: apiErrorResponse(
            400,
            '`from` or `to` is not a date, they are out of order, or they span more than 366 days (`INVALID_ARGUMENT`).',
          ),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', UsageQuerySchema.clone()),
      async (context) => {
        const who = caller(context);
        const { groupBy, ...filters } = context.req.valid('query');
        return context.json({
          data: await services.reporting.usage(
            {
              userId: who.userId,
              allRuns: false,
            },
            {
              ...Object.fromEntries(
                Object.entries(filters).filter(([, value]) => value),
              ),
              groupBy,
            },
          ),
        });
      },
    );
  });

export default agentsPersonalGetUsage;
