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
  LeaseRequestSchema,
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
    '/agents/runners/jobs/:jobId/lease',
    authenticated,
    served,
    job(
      'agentsRunnerRenewJobLease',
      "Renew a job's lease",
      JobLeaseResponseSchema,
    ),
    apiValidator('param', JobParams),
    apiValidator('json', LeaseRequestSchema),
    async (context) =>
      context.json({
        data: await services.jobs.runner.lease(
          context.get('runner'),
          context.req.valid('param').jobId,
        ),
      }),
  );
}
/** POST /api/agents/runners/jobs/:jobId/lease. */
const agentsRunnerRenewJobLease: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(container.resolve(agentsToken)) as unknown as Hono,
  );
export default agentsRunnerRenewJobLease;
