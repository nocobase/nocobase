import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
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

/** POST /api/settings/agents/runners/:runnerId/quota/clear. */
const agentsClearRunnerQuota: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { quotaInput, runnerParam, notVisible, revocableRunner } =
      runnerAdminRoutes.runnerAdminRequestHelpers(services);

    return new Hono().onError(errorHandler).post(
      '/settings/agents/runners/:runnerId/quota/clear',
      requireRunnerAdmin(container, 'manage'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Clear a runtime quota mark',
        description:
          'Removes the selected quota mark, whether or not its reset time is known, and the usage last reported for it, so neither the mark nor the pause threshold holds that work back. Without a window, every window of the target is cleared. The threshold itself stays. Clear it only after the quota is restored: the next run reports the actual usage again.',
        operationId: 'agentsClearRunnerQuota',
        ...cliRoute({
          action: 'agents.runners/manage',
          command: 'runtime quota clear',
          args: ['runnerId'],
          flags: { runnerId: { name: 'runtime' } },
        }),
        responses: {
          204: emptyResponse(),
          ...apiErrorResponses,
          403: apiErrorResponse(
            403,
            'Only the runtime owner or a runtime administrator may clear a quota mark.',
          ),
          404: notVisible,
          409: apiErrorResponse(
            409,
            'A concurrent quota change requires retrying (REVISION_CONFLICT).',
          ),
        },
      }),
      runnerParam,
      apiValidator('json', quotaInput()),
      async (context) => {
        const runner = await revocableRunner(context);
        await services.runners.clearQuota(runner.id, context.req.valid('json'));
        return context.body(null, 204);
      },
    );
  });

export default agentsClearRunnerQuota;
