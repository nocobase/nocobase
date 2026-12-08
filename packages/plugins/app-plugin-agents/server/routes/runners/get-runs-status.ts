import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import type { Hono } from 'hono';

import {
  runnerRunsRoutes,
  runnerAuthentication,
  requireServedRunner,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { StatusResponseSchema, report, domainRouter } = runnerRunsRoutes;
type Agents = runnerRunsRoutes.Agents;
type RunnerEnv = runnerRunsRoutes.RunnerEnv;

export function createRoute(services: Agents): Hono<RunnerEnv> {
  const router = domainRouter<RunnerEnv>();

  const { runParam } = runnerRunsRoutes.runnerRunsRequestHelpers();

  return router.get(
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
}
/** GET /api/agents/runners/runs/:runId/status. */
const agentsRunnerGetRunStatus: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(container.resolve(agentsToken)) as unknown as Hono,
  );
export default agentsRunnerGetRunStatus;
