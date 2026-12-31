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
  runnerAdminRoutes,
  requireRunnerAdmin,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';

const { tags, RunnerHeldItemSchema, caller, conversationLabel } =
  runnerAdminRoutes;

/** GET /api/me/agents/runners/:runnerId/work. */
const agentsPersonalListRunnerWork: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runnerParam, notVisible, heldWork, visibleRunner } =
      runnerAdminRoutes.runnerAdminRequestHelpers(services);

    return new Hono().onError(errorHandler).get(
      '/me/agents/runners/:runnerId/work',
      requireRunnerAdmin(container, 'own'),
      describeRoute({
        tags,
        summary: 'Personal: List the work a runner holds',
        operationId: 'agentsPersonalListRunnerWork',
        ...cliRoute(false),
        description:
          'Only a runner or registration token owned by the signed-in user.',
        responses: {
          200: listResponse(RunnerHeldItemSchema.clone()),
          ...apiErrorResponses,
          404: notVisible,
        },
      }),
      runnerParam,
      async (context) => {
        const runner = await visibleRunner(context);
        const runs = await services.runnerView.held(
          runner,
          caller(context).userId,
          conversationLabel(context),
        );
        return context.json(await heldWork(runner.id, runs));
      },
    );
  });

export default agentsPersonalListRunnerWork;
