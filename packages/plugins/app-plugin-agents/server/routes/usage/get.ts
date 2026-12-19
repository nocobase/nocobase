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
const { tags, UsageReportSchema, UsageQuerySchema, caller } = adminRoutes;

/** GET /api/settings/agents/usage. */
const agentsGetUsage: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { usageOfAll } = adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).get(
      '/settings/agents/usage',
      agentsGuards(container).settings('agents.prices', 'read'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Get the usage report',
        operationId: 'agentsGetUsage',
        ...cliRoute({
          action: 'agents.prices/read',
          command: 'run usage',
          flags: {
            groupId: { name: 'group' },
            agentId: { name: 'agent' },
            userId: { name: 'user' },
          },
          examples: ['run usage --group-by agent --from 2026-09-01'],
        }),
        description:
          "What runs used and cost, grouped by `groupBy`, over `from` to `to` (UTC days, the last 30 by default, at most 366; with `subjectKind` and `subjectId`, that subject's runs, every day of them up to `to` unless `from` is given). Runs the caller counts on subjects they may no longer see add up to an unnamed row (`key` `''`) by subject or group, and a report of such a subject is empty. Requires agents.prices read.",
        responses: {
          200: dataResponse(UsageReportSchema),
          400: apiErrorResponse(
            400,
            '`from` or `to` is not a date, they are out of order, or they span more than 366 days (`INVALID_ARGUMENT`).',
          ),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', UsageQuerySchema),
      async (context) => {
        const who = caller(context);
        const { groupBy, ...filters } = context.req.valid('query');
        return context.json({
          data: await services.reporting.usage(
            {
              userId: who.userId,
              allRuns: await usageOfAll(who),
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

export default agentsGetUsage;
