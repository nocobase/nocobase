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
  personOrRunSecurity,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, ModelUsageReportSchema, UsageRangeQuery, caller } = adminRoutes;

/** GET /api/settings/agents/usage/models. */
const agentsGetModelUsage: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { usageOfAll } = adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).get(
      '/settings/agents/usage/models',
      agentsGuards(container).settings('agents.prices', 'read'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Get the model usage outside runs',
        operationId: 'agentsGetModelUsage',
        ...cliRoute({ action: 'agents.prices/read', command: 'model usage' }),
        description:
          "The application's own model calls outside runs (embedding, reranking, utility texts) over `from` to `to`, by purpose, caller and model and day by day, and apart the Chat Agent turns recorded before turns became runs. Rows only for a reader of usage (`agents.prices` read, or whom the application's usage policy admits).",
        responses: {
          200: dataResponse(ModelUsageReportSchema),
          400: apiErrorResponse(
            400,
            '`from` or `to` is not a date, they are out of order, or they span more than 366 days (`INVALID_ARGUMENT`).',
          ),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', UsageRangeQuery),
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
              allRuns: await usageOfAll(who),
            },
            range,
          ),
        });
      },
    );
  });

export default agentsGetModelUsage;
