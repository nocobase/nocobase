import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiValidator,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  runnerRunsRoutes,
  runnerAuthentication,
  requireServedRunner,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { StartRequestSchema, StartResponseSchema, report } = runnerRunsRoutes;

/** POST /api/agents/runners/runs/:runId/start. */
const agentsRunnerStartRun: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runParam } = runnerRunsRoutes.runnerRunsRequestHelpers();

    return new Hono()
      .onError(errorHandler)
      .post(
        '/agents/runners/runs/:runId/start',
        runnerAuthentication(services),
        requireServedRunner,
        report(
          'agentsRunnerStartRun',
          'Report that a run started',
          StartResponseSchema,
        ),
        runParam,
        apiValidator('json', StartRequestSchema),
        async (context) =>
          context.json({
            data: await services.reports.start(
              context.get('runner'),
              context.req.valid('param').runId,
              context.req.valid('json'),
            ),
          }),
      );
  });

export default agentsRunnerStartRun;
