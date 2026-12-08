import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiValidator,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  runnerRunsRoutes,
  runnerAuthentication,
  requireServedRunner,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { EventsRequestSchema, EventsResponseSchema, decodeGzipReport, report } =
  runnerRunsRoutes;

/** POST /api/agents/runners/runs/:runId/events. */
const agentsRunnerReportRunEvents: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runParam } = runnerRunsRoutes.runnerRunsRequestHelpers();

    return new Hono().onError(errorHandler).post(
      '/agents/runners/runs/:runId/events',
      runnerAuthentication(services),
      requireServedRunner,
      report(
        'agentsRunnerReportRunEvents',
        "Report a run's events",
        EventsResponseSchema,
        {
          gzip: true,
          description:
            'Appends canonical transcript events; negotiated conversation previews are delivered in memory without storage.',
        },
      ),
      runParam,
      decodeGzipReport,
      apiValidator('json', EventsRequestSchema),
      async (context) =>
        context.json({
          data: await services.reports.events(
            context.get('runner'),
            context.req.valid('param').runId,
            context.req.valid('json'),
          ),
        }),
    );
  });

export default agentsRunnerReportRunEvents;
