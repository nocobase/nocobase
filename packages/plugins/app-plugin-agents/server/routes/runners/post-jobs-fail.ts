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
  JobFailRequestSchema,
  JobParams,
  decodeGzipReport,
  job,
} = runnerRoutes;

/** POST /api/agents/runners/jobs/:jobId/fail. */
const agentsRunnerFailJob: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { authenticated, served } =
      runnerRoutes.runnerRequestHelpers(services);

    return new Hono().onError(errorHandler).post(
      '/agents/runners/jobs/:jobId/fail',
      authenticated,
      served,
      job('agentsRunnerFailJob', 'Fail a job', JobFinishResponseSchema, {
        gzip: true,
      }),
      apiValidator('param', JobParams),
      decodeGzipReport,
      apiValidator('json', JobFailRequestSchema),
      async (context) =>
        context.json({
          data: await services.jobs.runner.fail(
            context.get('runner'),
            context.req.valid('param').jobId,
            context.req.valid('json'),
          ),
        }),
    );
  });

export default agentsRunnerFailJob;
