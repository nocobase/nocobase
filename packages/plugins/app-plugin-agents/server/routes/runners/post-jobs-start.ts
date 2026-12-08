import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiValidator,
} from '@nocobase/app-server/router';
import type { Hono } from 'hono';

import { runnerRoutes } from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const {
  JobLeaseResponseSchema,
  JobStartRequestSchema,
  domainRouter,
  JobParams,
  job,
} = runnerRoutes;

type Agents = runnerRoutes.Agents;

type RunnerEnv = runnerRoutes.RunnerEnv;

export function createRoute(services: Agents): Hono<RunnerEnv> {
  const router = domainRouter<RunnerEnv>();

  const { authenticated, served } = runnerRoutes.runnerRequestHelpers(services);

  return router.post(
    '/agents/runners/jobs/:jobId/start',
    authenticated,
    served,
    job(
      'agentsRunnerStartJob',
      'Report that a job started',
      JobLeaseResponseSchema,
    ),
    apiValidator('param', JobParams),
    apiValidator('json', JobStartRequestSchema),
    async (context) =>
      context.json({
        data: await services.jobs.runner.start(
          context.get('runner'),
          context.req.valid('param').jobId,
          context.req.valid('json'),
        ),
      }),
  );
}
/** POST /api/agents/runners/jobs/:jobId/start. */
const agentsRunnerStartJob: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(container.resolve(agentsToken)) as unknown as Hono,
  );
export default agentsRunnerStartJob;
