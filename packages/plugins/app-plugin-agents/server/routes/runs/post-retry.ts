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

/** POST /api/settings/agents/runs/:runId/retry. */
const agentsRetryRun: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runParam, noRun, machineViewer, runAccess } =
      adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).post(
      '/settings/agents/runs/:runId/retry',
      agentsGuards(container).settings('agents.agents', 'manage'),
      runAccess('manage'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Retry a run',
        operationId: 'agentsRetryRun',
        ...cliRoute({
          action: 'agents.agents/manage',
          command: 'run retry',
          args: ['runId'],
          flags: { runId: { name: 'run' } },
        }),
        description:
          'Queues a new run with the same input once. Whoever started or owns it, or a manager of agents, may. Repeating a retry returns RUN_ALREADY_RETRIED (FAILED_PRECONDITION) with the replacement run id.',
        responses: {
          200: dataResponse(RunSchema),
          400: apiErrorResponse(
            400,
            'The run cannot be retried (`RUN_NOT_RETRYABLE`) or has already been retried (`RUN_ALREADY_RETRIED`).',
          ),
          404: noRun,
          ...apiErrorResponses,
        },
      }),
      runParam,
      async (context) =>
        context.json({
          data: runForViewer(
            await services.runs.retry(
              context.req.valid('param').runId,
              caller(context).userId,
              // Display attribution trusts the client header. Other HTTP callers,
              // including API-key scripts, are runRecord; api is for service callers.
              context.req.header('x-nocobase-client') === 'cli'
                ? 'cli'
                : 'runRecord',
            ),
            await machineViewer(context),
          ),
        }),
    );
  });

export default agentsRetryRun;
