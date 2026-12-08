import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiValidator,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  runnerRoutes,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { JobLeaseResponseSchema, LeaseRequestSchema, JobParams, job } =
  runnerRoutes;

/** POST /api/agents/runners/jobs/:jobId/lease. */
const agentsRunnerRenewJobLease: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { authenticated, served } =
      runnerRoutes.runnerRequestHelpers(services);

    return new Hono()
      .onError(errorHandler)
      .post(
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
  });

export default agentsRunnerRenewJobLease;
