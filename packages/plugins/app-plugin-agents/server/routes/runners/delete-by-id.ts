import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
  cliRoute,
  describeRoute,
  emptyResponse,
} from '@nocobase/app-server/router';
import type { Hono, MiddlewareHandler } from 'hono';

import {
  runnerAdminRoutes,
  requireRunnerAdmin,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
type Agents = runnerAdminRoutes.Agents;
const { domainRouter, tags } = runnerAdminRoutes;

type AdminEnv = runnerAdminRoutes.AdminEnv;
export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { runnerParam, revokeErrors, revocableRunner } =
    runnerAdminRoutes.runnerAdminRequestHelpers(services);

  return router.delete(
    '/agents/runners/:runnerId',
    guard,
    describeRoute({
      tags,
      summary: 'Delete a runner',
      operationId: 'agentsDeleteRunner',
      ...cliRoute({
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
}
/** DELETE /api/agents/runners/:runnerId. */
const agentsDeleteRunner: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        requireRunnerAdmin(container),
      ) as unknown as Hono,
  );
export default agentsDeleteRunner;
