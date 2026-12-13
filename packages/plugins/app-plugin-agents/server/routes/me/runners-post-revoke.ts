import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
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
const { runnerPublicData, tags, RunnerSchema, caller } = runnerAdminRoutes;

/** POST /api/me/agents/runners/:runnerId/revoke. */
const agentsPersonalRevokeRunner: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runnerParam, revokeErrors, revocableRunner } =
      runnerAdminRoutes.runnerAdminRequestHelpers(services);

    return new Hono().onError(errorHandler).post(
      '/me/agents/runners/:runnerId/revoke',
      requireRunnerAdmin(container, 'own'),
      describeRoute({
        tags,
        summary: 'Personal: Revoke a runner',
        operationId: 'agentsPersonalRevokeRunner',
        ...cliRoute(false),
        description:
          'Only a runner or registration token owned by the signed-in user.',
        responses: { 200: dataResponse(RunnerSchema.clone()), ...revokeErrors },
      }),
      runnerParam,
      async (context) => {
        const runner = await revocableRunner(context);
        const by = caller(context).userId;
        const revoked = await services.runners.revoke(runner.id, { by });
        // What it held goes back to the queue now rather than at the next sweep.
        await services.sweeper.sweep();
        return context.json({ data: runnerPublicData(revoked) });
      },
    );
  });

export default agentsPersonalRevokeRunner;
