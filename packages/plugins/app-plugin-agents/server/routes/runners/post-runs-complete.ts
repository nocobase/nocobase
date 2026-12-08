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
const {
  CompleteRequestSchema,
  FinishResponseSchema,
  decodeGzipReport,
  report,
} = runnerRunsRoutes;

/** POST /api/agents/runners/runs/:runId/complete. */
const agentsRunnerCompleteRun: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runParam } = runnerRunsRoutes.runnerRunsRequestHelpers();

    return new Hono().onError(errorHandler).post(
      '/agents/runners/runs/:runId/complete',
      runnerAuthentication(services),
      requireServedRunner,
      report(
        'agentsRunnerCompleteRun',
        'Complete a run',
        FinishResponseSchema,
        {
          gzip: true,
        },
      ),
      runParam,
      decodeGzipReport,
      apiValidator('json', CompleteRequestSchema),
      async (context) =>
        context.json({
          data: await services.reports.complete(
            context.get('runner'),
            context.req.valid('param').runId,
            context.req.valid('json'),
          ),
        }),
    );
  });

export default agentsRunnerCompleteRun;
