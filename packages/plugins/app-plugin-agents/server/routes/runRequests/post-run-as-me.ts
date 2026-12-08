import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import type { Hono, MiddlewareHandler } from 'hono';

import {
  runRequestsRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
type Agents = runRequestsRoutes.Agents;
const { domainRouter, tags, RunRequestOutcomeSchema, noRequest, settledError } =
  runRequestsRoutes;
type AdminEnv = runRequestsRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { requests, party, requestParam } =
    runRequestsRoutes.runRequestsRequestHelpers(services);

  return router.post(
    '/agents/runRequests/:requestId/runAsMe',
    guard,
    party('requester'),
    describeRoute({
      tags,
      summary: 'Run a run request as the caller',
      operationId: 'agentsRunRunRequestAsMe',
      description:
        'The person who asked runs the work as themselves now, without waiting for confirmation: on their own runner or a shared runner, never on the runners of the person who answers for the subject. A pending request is withdrawn; an expired one that went nowhere may be run this way once. Rejected personal runner requests also allow one execution as the original requester, preserving the rejection. Refused with `NO_RUNNER_AVAILABLE` when no runner the caller may use can run the agent now, so the work never waits unseen.',
      ...cliRoute({
        command: 'run request run-as-me',
        args: ['requestId'],
        flags: { requestId: { name: 'request' } },
      }),
      responses: {
        200: dataResponse(RunRequestOutcomeSchema),
        400: settledError(
          ', no runner the caller may use can run the agent (`NO_RUNNER_AVAILABLE`), or the agent is archived (`AGENT_ARCHIVED`)',
        ),
        403: apiErrorResponse(
          403,
          'The caller did not ask it, or may not wake the agent (`FORBIDDEN`).',
        ),
        404: noRequest,
        409: apiErrorResponse(
          409,
          'The request changed concurrently; read it again.',
        ),
        401: apiErrorResponse(401),
        500: apiErrorResponse(500),
      },
    }),
    requestParam,
    async (context) =>
      context.json({
        data: await requests.runAsRequester(
          context.req.valid('param').requestId,
          context.get('caller').userId,
        ),
      }),
  );
}
/** POST /api/agents/runRequests/:requestId/runAsMe. */
const agentsRunRunRequestAsMe: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsRunRunRequestAsMe;
