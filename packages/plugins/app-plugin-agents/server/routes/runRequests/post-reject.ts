import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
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

import {
  errorHandler,
  runRequestsRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const {
  tags,
  RunRequestRejectInput,
  RunRequestSchema,
  noRequest,
  settledError,
} = runRequestsRoutes;

/** POST /api/agents/runRequests/:requestId/reject. */
const agentsRejectRunRequest: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { requests, party, requestParam } =
      runRequestsRoutes.runRequestsRequestHelpers(services);

    return new Hono().onError(errorHandler).post(
      '/agents/runRequests/:requestId/reject',
      agentsGuards(container).person,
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
  });

export default agentsRejectRunRequest;
