import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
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
const { runForViewer, tags, RunDetailSchema } = adminRoutes;

/** GET /api/me/agents/runs/:runId. */
const agentsPersonalGetRun: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runParam, noRun, machineViewer, runAccess } =
      adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).get(
      '/me/agents/runs/:runId',
      agentsGuards(container).personal,
      runAccess('read'),
      describeRoute({
        tags,
        summary: 'Personal: Get a run',
        operationId: 'agentsPersonalGetRun',
        ...cliRoute(false),
        description: 'Only runs started or owned by the signed-in user.',
        responses: {
          200: dataResponse(RunDetailSchema.clone()),
          404: noRun,
          ...apiErrorResponses,
        },
      }),
      runParam,
      async (context) =>
        context.json({
          data: runForViewer(
            await services.runs.detail(context.req.valid('param').runId),
            await machineViewer(context),
          ),
        }),
    );
  });

export default agentsPersonalGetRun;
