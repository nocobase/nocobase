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

import {
  runnerRunsRoutes,
  runnerAuthentication,
  requireServedRunner,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const {
  NpmCredentialRequestSchema,
  NpmCredentialSchema,
  heldWorkErrors,
  protocolHeader,
  runnerKeySecurity,
  tags,
  domainRouter,
} = runnerRunsRoutes;

type Agents = runnerRunsRoutes.Agents;
type RunnerEnv = runnerRunsRoutes.RunnerEnv;

export function createRoute(services: Agents): Hono<RunnerEnv> {
  const router = domainRouter<RunnerEnv>();

  const { runParam } = runnerRunsRoutes.runnerRunsRequestHelpers();

  return router.post(
    '/agents/runners/runs/:runId/npmCredentials',
    runnerAuthentication(services),
    requireServedRunner,
    describeRoute({
      tags,
      summary: "Get the private npm registry's token for a run",
      operationId: 'agentsRunnerGetRunNpmCredential',
      description:
        "The token of NocoBase's private npm registry (`NOCOBASE_NPM_REGISTRY`) the application gives, or `token: null` when it has none, while the runner holds the named attempt of the run under a live lease (the `npmCredentials` feature). A runner asks only when an install of the run needs that registry; `reason` and `package` are recorded. The token is never stored by the agents plugin.",
      // Runner protocol: only a runner calls it.
      ...cliRoute(false),
      security: runnerKeySecurity,
      parameters: [protocolHeader],
      responses: {
        200: dataResponse(NpmCredentialSchema),
        ...heldWorkErrors,
        403: apiErrorResponse(
          403,
          'Another runner holds the run (`RUN_NOT_OWNED`).',
        ),
        409: apiErrorResponse(
          409,
          'The run is no longer this runner’s: the lease was lost or ran out, or another attempt took it (`LEASE_LOST`).',
        ),
      },
    }),
    runParam,
    apiValidator('json', NpmCredentialRequestSchema),
    async (context) =>
      context.json({
        data: await services.npmCredentials.issue(
          context.get('runner'),
          context.req.valid('param').runId,
          context.req.valid('json'),
        ),
      }),
  );
}
/** POST /api/agents/runners/runs/:runId/npmCredentials. */
const agentsRunnerGetRunNpmCredential: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(container.resolve(agentsToken)) as unknown as Hono,
  );
export default agentsRunnerGetRunNpmCredential;
