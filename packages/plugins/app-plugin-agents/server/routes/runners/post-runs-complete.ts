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
  CompleteRequestSchema,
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
    '/agents/runners/runs/:runId/complete',
    runnerAuthentication(services),
    requireServedRunner,
    report('agentsRunnerCompleteRun', 'Complete a run', FinishResponseSchema, {
      gzip: true,
    }),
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
}
/** POST /api/agents/runners/runs/:runId/complete. */
const agentsRunnerCompleteRun: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(container.resolve(agentsToken)) as unknown as Hono,
  );
export default agentsRunnerCompleteRun;
