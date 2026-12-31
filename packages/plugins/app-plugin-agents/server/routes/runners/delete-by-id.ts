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
  personOrRunSecurity,
  errorHandler,
  runnerAdminRoutes,
  requireRunnerAdmin,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags } = runnerAdminRoutes;

/** DELETE /api/settings/agents/runners/:runnerId. */
const agentsDeleteRunner: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runnerParam, revokeErrors, revocableRunner } =
      runnerAdminRoutes.runnerAdminRequestHelpers(services);

    return new Hono().onError(errorHandler).delete(
      '/settings/agents/runners/:runnerId',
      requireRunnerAdmin(container, 'manage'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Delete a runner',
        operationId: 'agentsDeleteRunner',
        ...cliRoute({
          action: 'agents.runners/manage',
          command: 'runtime delete',
          args: ['runnerId'],
          flags: { runnerId: { name: 'runtime' } },
          confirm: 'Delete this runtime?',
        }),
        description:
          'Deletes a revoked runner; its past runs keep its id. First run runtime revoke <runtime>, then runtime delete <runtime>.',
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

export default agentsDeleteRunner;
