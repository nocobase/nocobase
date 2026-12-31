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
  personOrRunSecurity,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { runForViewer, tags, RunDetailSchema } = adminRoutes;

/** GET /api/settings/agents/runs/:runId. */
const agentsGetRun: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runParam, noRun, runVisibility, machineViewer, runAccess } =
      adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).get(
      '/settings/agents/runs/:runId',
      agentsGuards(container).settings('agents.agents', 'read'),
      runAccess('read'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Get a run',
        operationId: 'agentsGetRun',
        ...cliRoute({
          action: 'agents.agents/read',
          command: 'run get',
          args: ['runId'],
          flags: { runId: { name: 'run' } },
        }),
        description: `With its inputs, repositories and usage. ${runVisibility}`,
        responses: {
          200: dataResponse(RunDetailSchema),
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

export default agentsGetRun;
