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
  EventsResponseSchema,
  JobEventsRequestSchema,
  JobParams,
  decodeGzipReport,
  job,
} = runnerRoutes;

/** POST /api/agents/runners/jobs/:jobId/events. */
const agentsRunnerReportJobEvents: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { authenticated, served } =
      runnerRoutes.runnerRequestHelpers(services);

    return new Hono()
      .onError(errorHandler)
      .post(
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
  });

export default agentsRunnerReportJobEvents;
