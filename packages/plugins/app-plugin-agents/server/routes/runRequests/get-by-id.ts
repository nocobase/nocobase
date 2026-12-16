import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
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
const { tags, RunRequestItemSchema, noRequest } = runRequestsRoutes;

/** GET /api/agents/runRequests/:requestId. */
const agentsGetRunRequest: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { visible, requestParam } =
      runRequestsRoutes.runRequestsRequestHelpers(services);

    return new Hono().onError(errorHandler).get(
      '/agents/runRequests/:requestId',
      agentsGuards(container).person,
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
  });

export default agentsGetRunRequest;
