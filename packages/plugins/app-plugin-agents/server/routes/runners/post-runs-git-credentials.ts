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
  GitCredentialRequestSchema,
  GitCredentialSchema,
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
    '/agents/runners/runs/:runId/gitCredentials',
    runnerAuthentication(services),
    requireServedRunner,
    describeRoute({
      tags,
      summary: "Get a credential for one of a run's repositories",
      operationId: 'agentsRunnerGetRunGitCredential',
      description:
        'A short-lived credential the application issues for one of the repositories the claim listed in `RunGit.onDemand`, compared exactly, while the runner holds the named attempt of the run under a live lease (the `gitCredentials` feature). `refresh` asks for a new credential after the remote refused the last one. The credential is never stored.',
      // Runner protocol: only a runner calls it.
      ...cliRoute(false),
      security: runnerKeySecurity,
      parameters: [protocolHeader],
      responses: {
        200: dataResponse(GitCredentialSchema),
        ...heldWorkErrors,
        403: apiErrorResponse(
          403,
          'Another runner holds the run (`RUN_NOT_OWNED`), or the application will not issue a credential for the repository (`REPO_ACCESS_DENIED`).',
        ),
        409: apiErrorResponse(
          409,
          'The run is no longer this runner’s: the lease was lost or ran out, or another attempt took it (`LEASE_LOST`).',
        ),
        503: apiErrorResponse(
          503,
          'The application cannot issue a credential just now, such as when its code host is unavailable or slow (`REPO_ACCESS_UNAVAILABLE`); ask again later.',
        ),
      },
    }),
    runParam,
    apiValidator('json', GitCredentialRequestSchema),
    async (context) =>
      context.json({
        data: await services.gitCredentials.issue(
          context.get('runner'),
          context.req.valid('param').runId,
          context.req.valid('json'),
        ),
      }),
  );
}
/** POST /api/agents/runners/runs/:runId/gitCredentials. */
const agentsRunnerGetRunGitCredential: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(container.resolve(agentsToken)) as unknown as Hono,
  );
export default agentsRunnerGetRunGitCredential;
