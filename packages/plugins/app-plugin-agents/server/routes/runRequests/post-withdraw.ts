import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
  apiErrorResponses,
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
const { domainRouter, tags, RunRequestSchema, noRequest, settledError } =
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
    '/agents/runRequests/:requestId/withdraw',
    guard,
    party('requester'),
    describeRoute({
      tags,
      summary: 'Withdraw a run request',
      operationId: 'agentsWithdrawRunRequest',
      description: 'Takes the request back; only the person who asked may.',
      ...cliRoute({
        command: 'run request withdraw',
        args: ['requestId'],
        flags: { requestId: { name: 'request' } },
      }),
      responses: {
        200: dataResponse(RunRequestSchema),
        400: settledError(),
        409: apiErrorResponse(
          409,
          'The request changed concurrently; read it again.',
        ),
        404: noRequest,
        ...apiErrorResponses,
      },
    }),
    requestParam,
    async (context) =>
      context.json({
        data: await requests.withdraw(
          context.req.valid('param').requestId,
          context.get('caller').userId,
        ),
      }),
  );
}
/** POST /api/agents/runRequests/:requestId/withdraw. */
const agentsWithdrawRunRequest: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsWithdrawRunRequest;
