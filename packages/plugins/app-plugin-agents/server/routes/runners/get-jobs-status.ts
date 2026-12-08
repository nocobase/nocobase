import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiValidator,
} from '@nocobase/app-server/router';
import type { Hono } from 'hono';

import { runnerRoutes } from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { JobStatusResponseSchema, domainRouter, JobParams, job } = runnerRoutes;
type Agents = runnerRoutes.Agents;

type RunnerEnv = runnerRoutes.RunnerEnv;

export function createRoute(services: Agents): Hono<RunnerEnv> {
  const router = domainRouter<RunnerEnv>();

  const { authenticated, served } = runnerRoutes.runnerRequestHelpers(services);

  return router.get(
    '/agents/runners/jobs/:jobId/status',
    authenticated,
    served,
    job(
      'agentsRunnerGetJobStatus',
      "Get a job's status",
      JobStatusResponseSchema,
      {
        description:
          'Whether the job should go on or stop (a cancellation was asked for). Reading it does not count as the runner being seen.',
      },
    ),
    apiValidator('param', JobParams),
    async (context) =>
      context.json({
        data: await services.jobs.runner.status(
          context.get('runner'),
          context.req.valid('param').jobId,
        ),
      }),
  );
}
/** GET /api/agents/runners/jobs/:jobId/status. */
const agentsRunnerGetJobStatus: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(container.resolve(agentsToken)) as unknown as Hono,
  );
export default agentsRunnerGetJobStatus;
