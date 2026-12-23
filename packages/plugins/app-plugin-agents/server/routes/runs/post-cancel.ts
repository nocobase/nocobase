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
  personOrRunSecurity,
  errorHandler,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { runForViewer, tags, RunSchema, caller } = adminRoutes;

/** POST /api/settings/agents/runs/:runId/cancel. */
const agentsCancelRun: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runParam, noRun, machineViewer, runAccess } =
      adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).post(
      '/settings/agents/runs/:runId/cancel',
      agentsGuards(container).settings('agents.agents', 'manage'),
      runAccess('manage'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Cancel a run',
        operationId: 'agentsCancelRun',
        ...cliRoute({
          action: 'agents.agents/manage',
          command: 'run cancel',
          args: ['runId'],
          flags: { runId: { name: 'run' } },
          confirm: 'Cancel this run?',
        }),
        description:
          'A queued run is cancelled at once; a held one is asked to stop. Whoever started or owns it, or a manager of agents, may.',
        responses: {
          200: dataResponse(RunSchema),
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

export default agentsCancelRun;
