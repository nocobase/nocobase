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
    '/agents/runRequests/:requestId/confirm',
    guard,
    party('responsible'),
    describeRoute({
      tags,
      summary: 'Confirm a run request',
      operationId: 'agentsConfirmRunRequest',
      description:
        "Runs the work as the request's responsible, who must still be able to wake the agent. Personal runner requests release the existing comment chain instead of creating another run. When the subject binds a current responsible resolver, it is rechecked; otherwise the application must reassign requests when responsibility changes. Administrators and agent managers cannot confirm for them. The original input joins only a run acting as the caller.",
      ...cliRoute({
        command: 'run request confirm',
        args: ['requestId'],
        flags: { requestId: { name: 'request' } },
        confirm: 'Run this request as you?',
      }),
      responses: {
        200: dataResponse(RunRequestOutcomeSchema),
        400: settledError(', or the agent is archived (`AGENT_ARCHIVED`)'),
        403: apiErrorResponse(
          403,
          'The caller does not answer for the subject, or may no longer wake the agent (`FORBIDDEN`).',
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
        data: await requests.confirm(
          context.req.valid('param').requestId,
          context.get('caller').userId,
        ),
      }),
  );
}
/** POST /api/agents/runRequests/:requestId/confirm. */
const agentsConfirmRunRequest: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsConfirmRunRequest;
