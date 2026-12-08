import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  runnerRunsRoutes,
  runnerAuthentication,
  requireServedRunner,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { StatusResponseSchema, report } = runnerRunsRoutes;

/** GET /api/agents/runners/runs/:runId/status. */
const agentsRunnerGetRunStatus: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runParam } = runnerRunsRoutes.runnerRunsRequestHelpers();

    return new Hono().onError(errorHandler).get(
      '/agents/runners/runs/:runId/status',
      runnerAuthentication(services),
      requireServedRunner,
      report(
        'agentsRunnerGetRunStatus',
        "Get a run's status",
        StatusResponseSchema,
        {
          description:
            'Whether the run goes on, a cancellation was asked for, and the inputs added since it started.',
        },
      ),
      runParam,
      async (context) =>
        context.json({
          data: await services.reports.status(
            context.get('runner'),
            context.req.valid('param').runId,
          ),
        }),
    );
  });

export default agentsRunnerGetRunStatus;
