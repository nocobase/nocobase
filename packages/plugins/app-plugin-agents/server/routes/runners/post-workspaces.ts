import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
  apiValidator,
  dataResponse,
  cliRoute,
  describeRoute,
} from '@nocobase/app-server/router';
import type { Hono } from 'hono';

import { runnerRoutes } from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const {
  WorkspacesRequestSchema,
  WorkspacesResponseSchema,
  domainRouter,
  protocolHeader,
  runnerKeyErrors,
  runnerKeySecurity,
  tags,
} = runnerRoutes;

type Agents = runnerRoutes.Agents;

type RunnerEnv = runnerRoutes.RunnerEnv;

export function createRoute(services: Agents): Hono<RunnerEnv> {
  const router = domainRouter<RunnerEnv>();

  const { authenticated, served } = runnerRoutes.runnerRequestHelpers(services);

  return router.post(
    '/agents/runners/workspaces',
    authenticated,
    served,
    describeRoute({
      tags,
      summary: "Report a runner's working directories",
      operationId: 'agentsRunnerReportWorkspaces',
      // Runner protocol: only a runner calls it.
      ...cliRoute(false),
      description:
        'Reports the working directories the runner keeps for this application, each with the last run that worked in it, its size and whether it holds unpushed work, and answers which of those runs belong to subjects whose work is over (`remove`: their directories may go) or goes on (`keep`). Runs of other runners, unknown runs, and subjects whose binding cannot say are in neither list. The report is kept for the runtimes pages. A runner sends it only when the heartbeat answer carries `workspaces`.',
      security: runnerKeySecurity,
      parameters: [protocolHeader],
      responses: {
        200: dataResponse(WorkspacesResponseSchema),
        400: apiErrorResponse(
          400,
          'The runner speaks a protocol this application does not serve (`PROTOCOL_UNSUPPORTED`).',
        ),
        ...runnerKeyErrors,
      },
    }),
    apiValidator('json', WorkspacesRequestSchema),
    async (context) =>
      context.json({
        data: await services.workspaces.report(
          context.get('runner'),
          context.req.valid('json'),
        ),
      }),
  );
}
/** POST /api/agents/runners/workspaces. */
const agentsRunnerReportWorkspaces: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(container.resolve(agentsToken)) as unknown as Hono,
  );
export default agentsRunnerReportWorkspaces;
