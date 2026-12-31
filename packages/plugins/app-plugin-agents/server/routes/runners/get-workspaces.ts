import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  personOrRunSecurity,
  runnerAdminRoutes,
  requireRunnerAdmin,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { notFound, tags, RunnerWorkspaceSchema, RunnerWorkspacePageMetaSchema } =
  runnerAdminRoutes;

/** GET /api/settings/agents/runners/:runnerId/workspaces. */
const agentsRunnerWorkspaces: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { workspaceQuery, runnerParam, workspacePage, runnerRights } =
      runnerAdminRoutes.runnerAdminRequestHelpers(services);

    return new Hono().onError(errorHandler).get(
      '/settings/agents/runners/:runnerId/workspaces',
      requireRunnerAdmin(container, 'read'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Read runtime workspace diagnostics',
        operationId: 'agentsRunnerWorkspaces',
        ...cliRoute({
          action: 'agents.runners/read',
          command: 'runtime workspaces',
          args: ['runnerId'],
          flags: { runnerId: { name: 'runtime' } },
        }),
        responses: {
          200: listResponse(
            RunnerWorkspaceSchema,
            RunnerWorkspacePageMetaSchema,
          ),
          ...apiErrorResponses,
        },
      }),
      runnerParam,
      apiValidator('query', workspaceQuery()),
      async (context) => {
        const runner = await services.runners.get(
          context.req.valid('param').runnerId,
        );
        const rights = await runnerRights(context, runner);
        if (!rights.see) throw notFound('Runner');
        return context.json(
          workspacePage(runner, rights.machine, context.req.valid('query')),
        );
      },
    );
  });

export default agentsRunnerWorkspaces;
