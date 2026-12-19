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

/** GET /api/me/agents/runners/:runnerId. */
const agentsPersonalGetRunner: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runnerParam, notVisible, takesOf, summarizeRunner, visibleRunner } =
      runnerAdminRoutes.runnerAdminRequestHelpers(services);

    return new Hono().onError(errorHandler).get(
      '/me/agents/runners/:runnerId',
      requireRunnerAdmin(container, 'own'),
      describeRoute({
        tags,
        summary: 'Personal: Get a runner',
        operationId: 'agentsPersonalGetRunner',
        ...cliRoute(false),
        description:
          'Only a runner or registration token owned by the signed-in user.',
        responses: {
          200: dataResponse(RunnerSummarySchema.clone()),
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

export default agentsPersonalGetRunner;
