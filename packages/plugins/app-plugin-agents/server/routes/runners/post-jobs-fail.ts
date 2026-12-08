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
  JobFinishResponseSchema,
  JobFailRequestSchema,
  domainRouter,
  JobParams,
  decodeGzipReport,
  job,
} = runnerRoutes;

type Agents = runnerRoutes.Agents;

type RunnerEnv = runnerRoutes.RunnerEnv;

export function createRoute(services: Agents): Hono<RunnerEnv> {
  const router = domainRouter<RunnerEnv>();

  const { authenticated, served } = runnerRoutes.runnerRequestHelpers(services);

  return router.post(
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
}
/** POST /api/agents/runners/jobs/:jobId/fail. */
const agentsRunnerFailJob: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(container.resolve(agentsToken)) as unknown as Hono,
  );
export default agentsRunnerFailJob;
