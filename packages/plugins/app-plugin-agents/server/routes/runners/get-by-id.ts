import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import type { Hono, MiddlewareHandler } from 'hono';

import {
  runnerAdminRoutes,
  requireRunnerAdmin,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { workspaceSummary, domainRouter, tags, RunnerSummarySchema } =
  runnerAdminRoutes;
type Agents = runnerAdminRoutes.Agents;

type AdminEnv = runnerAdminRoutes.AdminEnv;
export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { runnerParam, notVisible, takesOf, summarizeRunner, visibleRunner } =
    runnerAdminRoutes.runnerAdminRequestHelpers(services);

  return router.get(
    '/agents/runners/:runnerId',
    guard,
    describeRoute({
      tags,
      summary: 'Get a runner',
      operationId: 'agentsGetRunner',
      description:
        'Overview settings and workspace totals only. Directory details and recent run rows load from their own endpoints when the tab opens.',
      ...cliRoute({
        command: 'runtime get',
        args: ['runnerId'],
        flags: { runnerId: { name: 'runtime' } },
      }),
      responses: {
        200: dataResponse(RunnerSummarySchema),
        ...apiErrorResponses,
        404: notVisible,
      },
    }),
    runnerParam,
    async (context) => {
      const runner = await visibleRunner(context);
      return context.json({
        data: {
          ...(await summarizeRunner(
            context,
            {
              ...runner,
              workspaceUsage: runner.workspaceUsage
                ? { ...workspaceSummary(runner.workspaceUsage), workspaces: [] }
                : null,
            },
            await takesOf([runner]),
          )),
          recentRunsCount: await services.runnerView.recentCount(runner.id),
        },
      });
    },
  );
}
/** GET /api/agents/runners/:runnerId. */
const agentsGetRunner: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        requireRunnerAdmin(container),
      ) as unknown as Hono,
  );
export default agentsGetRunner;
