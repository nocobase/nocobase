import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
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
const {
  domainRouter,
  tags,
  RunRequestRejectInput,
  RunRequestSchema,
  noRequest,
  settledError,
} = runRequestsRoutes;
type AdminEnv = runRequestsRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { requests, party, requestParam } =
    runRequestsRoutes.runRequestsRequestHelpers(services);

  return router.post(
    '/agents/runRequests/:requestId/reject',
    guard,
    party('responsible'),
    describeRoute({
      tags,
      summary: 'Reject a run request',
      operationId: 'agentsRejectRunRequest',
      description:
        "Declines the work; only the request's responsible may. A personal runner rejection cancels unfinished work of that comment chain and the original requester may still use Run as me. The subject's current responsible resolver is rechecked when bound; otherwise the application must reassign requests on responsibility changes.",
      ...cliRoute({
        command: 'run request reject',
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
    apiValidator('json', RunRequestRejectInput),
    async (context) => {
      const { note } = context.req.valid('json');
      return context.json({
        data: await requests.reject(
          context.req.valid('param').requestId,
          context.get('caller').userId,
          note,
        ),
      });
    },
  );
}
/** POST /api/agents/runRequests/:requestId/reject. */
const agentsRejectRunRequest: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsRejectRunRequest;
