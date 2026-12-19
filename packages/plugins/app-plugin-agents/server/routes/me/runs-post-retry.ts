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

/** POST /api/me/agents/runs/:runId/retry. */
const agentsPersonalRetryRun: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runParam, noRun, machineViewer, runAccess } =
      adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).post(
      '/me/agents/runs/:runId/retry',
      agentsGuards(container).personal,
      runAccess('manage'),
      describeRoute({
        tags,
        summary: 'Personal: Retry a run',
        operationId: 'agentsPersonalRetryRun',
        ...cliRoute(false),
        description: 'Only runs started or owned by the signed-in user.',
        responses: {
          200: dataResponse(RunSchema.clone()),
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

export default agentsPersonalRetryRun;
