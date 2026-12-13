import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
  cliRoute,
  describeRoute,
  emptyResponse,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  runnerAdminRoutes,
  requireRunnerAdmin,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags } = runnerAdminRoutes;

/** DELETE /api/me/agents/runners/:runnerId. */
const agentsPersonalDeleteRunner: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runnerParam, revokeErrors, revocableRunner } =
      runnerAdminRoutes.runnerAdminRequestHelpers(services);

    return new Hono().onError(errorHandler).delete(
      '/me/agents/runners/:runnerId',
      requireRunnerAdmin(container, 'own'),
      describeRoute({
        tags,
        summary: 'Personal: Delete a runner',
        operationId: 'agentsPersonalDeleteRunner',
        ...cliRoute(false),
        description:
          'Only a runner or registration token owned by the signed-in user.',
        responses: {
          204: emptyResponse(),
          ...revokeErrors,
          400: apiErrorResponse(
            400,
            'The runner is not revoked (`RUNNER_NOT_REVOKED`).',
          ),
        },
      }),
      runnerParam,
      async (context) => {
        const runner = await revocableRunner(context);
        await services.runners.remove(runner.id);
        return context.body(null, 204);
      },
    );
  });

export default agentsPersonalDeleteRunner;
