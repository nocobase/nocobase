import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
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
const { runnerList, tags, RunnerListItemSchema } = runnerAdminRoutes;
/** GET /api/settings/agents/runners. */
const agentsListRunners: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    return new Hono().onError(errorHandler).get(
      '/settings/agents/runners',
      requireRunnerAdmin(container, 'read'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'List runners',
        operationId: 'agentsListRunners',
        ...cliRoute({
          action: 'agents.runners/read',
          command: 'runtime list',
          columns: [
            'id',
            'name',
            'status',
            'ownerName',
            'trust',
            'activeRuns',
            'workspaceUsage.count',
            'workspaceUsage.unpushedCount',
            'workspaceUsage.disk.freeBytes',
          ],
        }),
        description:
          "Requires agents.runners read. Workspace usage contains totals only; use runtime workspaces (GET /agents/runners/:runnerId/workspaces) for directory diagnostics. Quota carries only tool quota marks and usage whose reset has not passed, with the pause thresholds; the runtime's own read has the rest.",
        responses: {
          200: listResponse(RunnerListItemSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) => {
        const runners = await services.runners.list({
          workspaceDetails: false,
        });
        const data = await runnerList(services, context, runners);
        return context.json({ data, meta: { total: data.length } });
      },
    );
  });

export default agentsListRunners;
