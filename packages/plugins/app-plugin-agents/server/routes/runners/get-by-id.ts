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
  runnerAdminRoutes,
  requireRunnerAdmin,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { workspaceSummary, tags, RunnerSummarySchema } = runnerAdminRoutes;

/** GET /api/agents/runners/:runnerId. */
const agentsGetRunner: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runnerParam, notVisible, takesOf, summarizeRunner, visibleRunner } =
      runnerAdminRoutes.runnerAdminRequestHelpers(services);

    return new Hono().onError(errorHandler).get(
      '/agents/runners/:runnerId',
      requireRunnerAdmin(container),
      describeRoute({
        tags,
        summary: 'Get a runner',
        operationId: 'agentsGetRunner',
        description:
          'Overview settings and workspace totals only. Directory details and recent run rows load from their own endpoints when the tab opens.',
        ...cliRoute({
          command: 'runtime get',
          args: ['runnerId'],
          flags: { runnerId: { name: 'runtime' } },
        }),
        responses: {
          200: dataResponse(RunnerSummarySchema),
          ...apiErrorResponses,
          404: notVisible,
        },
      }),
      runnerParam,
      async (context) => {
        const runner = await visibleRunner(context);
        return context.json({
          data: {
            ...(await summarizeRunner(
              context,
              {
                ...runner,
                workspaceUsage: runner.workspaceUsage
                  ? {
                      ...workspaceSummary(runner.workspaceUsage),
                      workspaces: [],
                    }
                  : null,
              },
              await takesOf([runner]),
            )),
            recentRunsCount: await services.runnerView.recentCount(runner.id),
          },
        });
      },
    );
  });

export default agentsGetRunner;
