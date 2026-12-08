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
const { JobStatusResponseSchema, JobParams, job } = runnerRoutes;

/** GET /api/agents/runners/jobs/:jobId/status. */
const agentsRunnerGetJobStatus: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { authenticated, served } =
      runnerRoutes.runnerRequestHelpers(services);

    return new Hono().onError(errorHandler).get(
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
  });

export default agentsRunnerGetJobStatus;
