import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
  apiErrorResponses,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { runForViewer, tags, RunSchema, caller } = adminRoutes;

/** POST /api/me/agents/runs/:runId/cancel. */
const agentsPersonalCancelRun: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runParam, noRun, machineViewer, runAccess } =
      adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).post(
      '/me/agents/runs/:runId/cancel',
      agentsGuards(container).personal,
      runAccess('manage'),
      describeRoute({
        tags,
        summary: 'Personal: Cancel a run',
        operationId: 'agentsPersonalCancelRun',
        ...cliRoute(false),
        description: 'Only runs started or owned by the signed-in user.',
        responses: {
          200: dataResponse(RunSchema.clone()),
          400: apiErrorResponse(400, 'The run has ended (`RUN_NOT_ACTIVE`).'),
          404: noRun,
          ...apiErrorResponses,
        },
      }),
      runParam,
      async (context) =>
        context.json({
          data: runForViewer(
            await services.runs.cancel(
              context.req.valid('param').runId,
              caller(context).userId,
              undefined,
              // A run's own token stops work as that agent, not as the person it acts for.
              caller(context).run
                ? { byRunId: caller(context).run!.id }
                : undefined,
            ),
            await machineViewer(context),
          ),
        }),
    );
  });

export default agentsPersonalCancelRun;
