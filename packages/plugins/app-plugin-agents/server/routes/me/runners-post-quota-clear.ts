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

import { z } from 'zod';
import {
  errorHandler,
  runnerAdminRoutes,
  requireRunnerAdmin,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { AgentToolSchema, tags } = runnerAdminRoutes;

/** POST /api/me/agents/runners/:runnerId/quota/clear. */
const agentsPersonalClearRunnerQuota: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runnerParam, notVisible, revocableRunner } =
      runnerAdminRoutes.runnerAdminRequestHelpers(services);

    return new Hono().onError(errorHandler).post(
      '/me/agents/runners/:runnerId/quota/clear',
      requireRunnerAdmin(container, 'own'),
      describeRoute({
        tags,
        summary: 'Personal: Clear a runtime quota mark',
        operationId: 'agentsPersonalClearRunnerQuota',
        ...cliRoute(false),
        description:
          'Only a runner or registration token owned by the signed-in user.',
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
      apiValidator(
        'json',
        z.strictObject({
          tool: AgentToolSchema.describe(
            'The coding tool whose quota mark is selected.',
          ),
          scope: z
            .enum(['tool', 'provider', 'model'])
            .describe('The scope of the selected quota mark.'),
          target: z
            .string()
            .max(200)
            .describe('The provider or model id; empty for a whole-tool mark.'),
          window: z
            .string()
            .min(1)
            .max(100)
            .describe('The selected usage window.'),
        }),
      ),
      async (context) => {
        const runner = await revocableRunner(context);
        await services.runners.clearQuota(runner.id, context.req.valid('json'));
        return context.body(null, 204);
      },
    );
  });

export default agentsPersonalClearRunnerQuota;
