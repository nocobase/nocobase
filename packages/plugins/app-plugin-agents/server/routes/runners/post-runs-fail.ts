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
  requestToolDetection,
  FailRequestSchema,
  FinishResponseSchema,
  decodeGzipReport,
  report,
} = runnerRunsRoutes;

/** POST /api/agents/runners/runs/:runId/fail. */
const agentsRunnerFailRun: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runParam } = runnerRunsRoutes.runnerRunsRequestHelpers();

    return new Hono().onError(errorHandler).post(
      '/agents/runners/runs/:runId/fail',
      runnerAuthentication(services),
      requireServedRunner,
      report('agentsRunnerFailRun', 'Fail a run', FinishResponseSchema, {
        gzip: true,
      }),
      runParam,
      decodeGzipReport,
      apiValidator('json', FailRequestSchema),
      async (context) => {
        const runner = context.get('runner');
        const failure = context.req.valid('json');
        const data = await services.reports.fail(
          runner,
          context.req.valid('param').runId,
          failure,
        );
        if (failure.reason === 'toolAuth') requestToolDetection(runner.id);
        return context.json({ data });
      },
    );
  });

export default agentsRunnerFailRun;
