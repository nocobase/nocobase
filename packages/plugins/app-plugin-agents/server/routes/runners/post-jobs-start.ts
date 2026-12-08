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
const { JobLeaseResponseSchema, JobStartRequestSchema, JobParams, job } =
  runnerRoutes;

/** POST /api/agents/runners/jobs/:jobId/start. */
const agentsRunnerStartJob: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { authenticated, served } =
      runnerRoutes.runnerRequestHelpers(services);

    return new Hono()
      .onError(errorHandler)
      .post(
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
  });

export default agentsRunnerStartJob;
