import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import type { Hono, MiddlewareHandler } from 'hono';

import {
  runnerAdminRoutes,
  runnerAdminOptions,
  requireRunnerAdmin,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
type Agents = runnerAdminRoutes.Agents;
const { runnerPublicData, domainRouter, tags, RunnerSchema, caller } =
  runnerAdminRoutes;

type AdminEnv = runnerAdminRoutes.AdminEnv;

type AdminAuditLogger = runnerAdminRoutes.AdminAuditLogger;
type AdminRoutesOptions = runnerAdminRoutes.AdminRoutesOptions;
export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
  options: AdminRoutesOptions = {},
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { runnerParam, revokeErrors, revocableRunner } =
    runnerAdminRoutes.runnerAdminRequestHelpers(services);
  const audit: AdminAuditLogger = options.logger ?? {
    info: (details, message) => console.info(message, details),
  };
  return router.post(
    '/agents/runners/:runnerId/revoke',
    guard,
    describeRoute({
      tags,
      summary: 'Revoke a runner',
      operationId: 'agentsRevokeRunner',
      ...cliRoute({
        command: 'runtime revoke',
        args: ['runnerId'],
        flags: { runnerId: { name: 'runtime' } },
        confirm:
          'Revoke this runtime? It stops taking work and must register again.',
      }),
      description:
        "Revokes the runner and its keys; the runs and jobs it held go back to the queue. Its owner or a manager of runners (`agents.runners` manage); a manager revoking someone else's runner tells its owner.",
      responses: { 200: dataResponse(RunnerSchema), ...revokeErrors },
    }),
    runnerParam,
    async (context) => {
      const runner = await revocableRunner(context);
      const by = caller(context).userId;
      const revoked = await services.runners.revoke(runner.id, { by });
      if (runner.ownerUserId !== null && runner.ownerUserId !== by)
        audit.info(
          {
            event: 'agents.runner.revoked',
            runnerId: runner.id,
            runnerName: runner.name,
            ownerUserId: runner.ownerUserId,
            actorId: by,
          },
          "A manager of runners revoked someone else's runner.",
        );
      // What it held goes back to the queue now rather than at the next sweep.
      await services.sweeper.sweep();
      return context.json({ data: runnerPublicData(revoked) });
    },
  );
}
/** POST /api/agents/runners/:runnerId/revoke. */
const agentsRevokeRunner: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        requireRunnerAdmin(container),
        runnerAdminOptions(container),
      ) as unknown as Hono,
  );
export default agentsRevokeRunner;
