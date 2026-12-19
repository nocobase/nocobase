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
const { CancelAckRequestSchema, FinishResponseSchema, report } =
  runnerRunsRoutes;

/** POST /api/agents/runners/runs/:runId/cancelAck. */
const agentsRunnerAcknowledgeRunCancel: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runParam } = runnerRunsRoutes.runnerRunsRequestHelpers();

    return new Hono()
      .onError(errorHandler)
      .post(
        '/agents/runners/runs/:runId/cancelAck',
        runnerAuthentication(services),
        requireServedRunner,
        report(
          'agentsRunnerAcknowledgeRunCancel',
          "Acknowledge a run's cancellation",
          FinishResponseSchema,
        ),
        runParam,
        apiValidator('json', CancelAckRequestSchema),
        async (context) =>
          context.json({
            data: await services.reports.cancelAck(
              context.get('runner'),
              context.req.valid('param').runId,
              context.req.valid('json'),
            ),
          }),
      );
  });

export default agentsRunnerAcknowledgeRunCancel;
