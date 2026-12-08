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
  runRequestsRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
type Agents = runRequestsRoutes.Agents;
const { domainRouter, tags, RunRequestItemSchema, noRequest } =
  runRequestsRoutes;
type AdminEnv = runRequestsRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { visible, requestParam } =
    runRequestsRoutes.runRequestsRequestHelpers(services);

  return router.get(
    '/agents/runRequests/:requestId',
    guard,
    describeRoute({
      tags,
      summary: 'Get a run request',
      operationId: 'agentsGetRunRequest',
      description:
        'With the input as it was asked, in full: what confirming it runs. For the person who answers for it and the person who asked it.',
      ...cliRoute({
        command: 'run request get',
        args: ['requestId'],
        flags: { requestId: { name: 'request' } },
      }),
      responses: {
        200: dataResponse(RunRequestItemSchema),
        404: noRequest,
        ...apiErrorResponses,
      },
    }),
    requestParam,
    async (context) => context.json({ data: await visible(context) }),
  );
}
/** GET /api/agents/runRequests/:requestId. */
const agentsGetRunRequest: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsGetRunRequest;
