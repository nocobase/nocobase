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
const {
  JobFinishResponseSchema,
  JobCompleteRequestSchema,
  JobParams,
  decodeGzipReport,
  job,
} = runnerRoutes;

/** POST /api/agents/runners/jobs/:jobId/complete. */
const agentsRunnerCompleteJob: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { authenticated, served } =
      runnerRoutes.runnerRequestHelpers(services);

    return new Hono().onError(errorHandler).post(
      '/agents/runners/jobs/:jobId/complete',
      authenticated,
      served,
      job(
        'agentsRunnerCompleteJob',
        'Complete a job',
        JobFinishResponseSchema,
        {
          gzip: true,
        },
      ),
      apiValidator('param', JobParams),
      decodeGzipReport,
      apiValidator('json', JobCompleteRequestSchema),
      async (context) =>
        context.json({
          data: await services.jobs.runner.complete(
            context.get('runner'),
            context.req.valid('param').jobId,
            context.req.valid('json'),
          ),
        }),
    );
  });

export default agentsRunnerCompleteJob;
