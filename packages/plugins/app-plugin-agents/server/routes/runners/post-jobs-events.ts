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
  EventsResponseSchema,
  JobEventsRequestSchema,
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
    '/agents/runners/jobs/:jobId/events',
    authenticated,
    served,
    job(
      'agentsRunnerReportJobEvents',
      "Report a job's events",
      EventsResponseSchema,
      { gzip: true },
    ),
    apiValidator('param', JobParams),
    decodeGzipReport,
    apiValidator('json', JobEventsRequestSchema),
    async (context) =>
      context.json({
        data: await services.jobs.runner.events(
          context.get('runner'),
          context.req.valid('param').jobId,
          context.req.valid('json'),
        ),
      }),
  );
}
/** POST /api/agents/runners/jobs/:jobId/events. */
const agentsRunnerReportJobEvents: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(container.resolve(agentsToken)) as unknown as Hono,
  );
export default agentsRunnerReportJobEvents;
