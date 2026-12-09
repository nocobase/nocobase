import { Hono } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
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
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, ConfigOutput } = chatRoutes;

/** GET /api/agents/conversations/:conversationId/config. */
const agentsGetConversationConfig: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { trusted, conversationParam, conversationId } =
      chatRoutes.chatRequestHelpers(services);

    const router = new Hono().onError(errorHandler);
    router.get(
      '/agents/conversations/:conversationId/config',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: 'Read the saved OnlineAgent configuration',
        operationId: 'agentsGetConversationConfig',
        ...cliRoute(false),
        responses: {
          200: dataResponse(ConfigOutput),
          ...apiErrorResponses,
        },
      }),
      conversationParam,
      async (context) => {
        const config = await services.onlineAgent.configuration(
          trusted(context),
          conversationId(context),
        );
        return context.json({ data: config });
      },
    );
    return router;
  });

export default agentsGetConversationConfig;
