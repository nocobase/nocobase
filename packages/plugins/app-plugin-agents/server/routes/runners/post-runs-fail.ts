import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiValidator,
} from '@nocobase/app-server/router';
import type { Hono } from 'hono';

import {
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
  domainRouter,
} = runnerRunsRoutes;

type Agents = runnerRunsRoutes.Agents;
type RunnerEnv = runnerRunsRoutes.RunnerEnv;

export function createRoute(services: Agents): Hono<RunnerEnv> {
  const router = domainRouter<RunnerEnv>();

  const { runParam } = runnerRunsRoutes.runnerRunsRequestHelpers();

  return router.post(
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
}
/** POST /api/agents/runners/runs/:runId/fail. */
const agentsRunnerFailRun: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(container.resolve(agentsToken)) as unknown as Hono,
  );
export default agentsRunnerFailRun;
