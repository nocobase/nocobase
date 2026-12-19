import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
  apiErrorResponses,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  runRequestsRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, RunRequestSchema, noRequest, settledError } = runRequestsRoutes;

/** POST /api/agents/runRequests/:requestId/withdraw. */
const agentsWithdrawRunRequest: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { requests, party, requestParam } =
      runRequestsRoutes.runRequestsRequestHelpers(services);

    return new Hono().onError(errorHandler).post(
      '/agents/runRequests/:requestId/withdraw',
      agentsGuards(container).person,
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
  });

export default agentsWithdrawRunRequest;
