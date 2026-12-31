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
const { LeaseRequestSchema, LeaseResponseSchema, report } = runnerRunsRoutes;

/** POST /api/agents/runners/runs/:runId/lease. */
const agentsRunnerRenewRunLease: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runParam } = runnerRunsRoutes.runnerRunsRequestHelpers();

    return new Hono()
      .onError(errorHandler)
      .post(
        '/agents/runners/runs/:runId/lease',
        runnerAuthentication(services),
        requireServedRunner,
        report(
          'agentsRunnerRenewRunLease',
          "Renew a run's lease",
          LeaseResponseSchema,
        ),
        runParam,
        apiValidator('json', LeaseRequestSchema),
        async (context) =>
          context.json({
            data: await services.reports.lease(
              context.get('runner'),
              context.req.valid('param').runId,
            ),
          }),
      );
  });

export default agentsRunnerRenewRunLease;
