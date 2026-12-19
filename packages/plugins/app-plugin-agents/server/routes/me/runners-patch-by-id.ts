import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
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
const {
  requestToolDetection,
  runnerPublicData,
  forbidden,
  tags,
  RunnerPatchInput,
  RunnerSchema,
} = runnerAdminRoutes;

/** PATCH /api/me/agents/runners/:runnerId. */
const agentsPersonalUpdateRunner: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runnerParam, notVisible, visibleRunner } =
      runnerAdminRoutes.runnerAdminRequestHelpers(services);
    const editErrors = {
      ...apiErrorResponses,
      403: apiErrorResponse(
        403,
        'Only the owner may edit personal tools. A manager of runners (`agents.runners` manage) may edit shared tools, and other settings only once the owner can no longer act.',
      ),
      404: notVisible,
    };
    return new Hono().onError(errorHandler).patch(
      '/me/agents/runners/:runnerId',
      requireRunnerAdmin(container, 'own'),
      describeRoute({
        tags,
        summary: 'Personal: Update a runner',
        operationId: 'agentsPersonalUpdateRunner',
        ...cliRoute(false),
        description:
          'Only a runner or registration token owned by the signed-in user.',
        responses: { 200: dataResponse(RunnerSchema.clone()), ...editErrors },
      }),
      runnerParam,
      apiValidator('json', RunnerPatchInput.clone()),
      async (context) => {
        const runner = await visibleRunner(context);
        const patch = context.req.valid('json');
        if (patch.trust === 'team' && runner.trust !== 'team')
          throw forbidden('Personal runners cannot be shared.');
        const { redetectTools, ...settings } = patch;
        const saved = Object.keys(settings).length
          ? await services.runners.update(runner.id, settings)
          : runner;
        if (redetectTools) requestToolDetection(runner.id);
        return context.json({ data: runnerPublicData(saved) });
      },
    );
  });

export default agentsPersonalUpdateRunner;
