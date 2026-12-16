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
  runnerAdminRoutes,
  requireRunnerAdmin,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const {
  tags,
  RunnerRecentRunSchema,
  RunnerRunsQuery,
  RunnerRunsPageMetaSchema,
  caller,
  conversationLabel,
} = runnerAdminRoutes;

/** GET /api/me/agents/runners/:runnerId/runs. */
const agentsPersonalListRunnerRuns: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runnerParam, notVisible, visibleRunner } =
      runnerAdminRoutes.runnerAdminRequestHelpers(services);

    return new Hono().onError(errorHandler).get(
      '/me/agents/runners/:runnerId/runs',
      requireRunnerAdmin(container, 'own'),
      describeRoute({
        tags,
        summary: "Personal: List a runner's recent runs",
        operationId: 'agentsPersonalListRunnerRuns',
        ...cliRoute(false),
        description:
          'Only a runner or registration token owned by the signed-in user.',
        responses: {
          200: listResponse(
            RunnerRecentRunSchema.clone(),
            RunnerRunsPageMetaSchema,
          ),
          ...apiErrorResponses,
          404: notVisible,
        },
      }),
      runnerParam,
      apiValidator('query', RunnerRunsQuery.clone()),
      async (context) => {
        const runner = await visibleRunner(context);
        const page = await services.runnerView.recent(
          runner,
          caller(context).userId,
          context.req.valid('query').cursor,
          conversationLabel(context),
        );
        return context.json(page);
      },
    );
  });

export default agentsPersonalListRunnerRuns;
