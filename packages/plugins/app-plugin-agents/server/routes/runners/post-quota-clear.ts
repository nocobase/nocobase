import type { AppPluginApplication } from '@nocobase/app-server/plugins';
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
import type { Hono, MiddlewareHandler } from 'hono';

import { z } from 'zod';
import {
  runnerAdminRoutes,
  requireRunnerAdmin,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { AgentToolSchema, domainRouter, tags } = runnerAdminRoutes;
type Agents = runnerAdminRoutes.Agents;

type AdminEnv = runnerAdminRoutes.AdminEnv;
export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { runnerParam, notVisible, revocableRunner } =
    runnerAdminRoutes.runnerAdminRequestHelpers(services);

  return router.post(
    '/agents/runners/:runnerId/quota/clear',
    guard,
    describeRoute({
      tags,
      summary: 'Clear a runtime quota mark',
      description:
        'Removes the selected quota mark, whether or not its reset time is known, so the runtime takes that work again at once. Clear it only after the quota is restored: the next exhausted report marks it again.',
      operationId: 'agentsClearRunnerQuota',
      ...cliRoute({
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
}
/** POST /api/agents/runners/:runnerId/quota/clear. */
const agentsClearRunnerQuota: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        requireRunnerAdmin(container),
      ) as unknown as Hono,
  );
export default agentsClearRunnerQuota;
