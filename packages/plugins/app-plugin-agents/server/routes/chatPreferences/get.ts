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
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, ChatDefaultAgentSchema } = chatRoutes;

/** GET /api/agents/chatPreferences. */
const agentsGetChatPreferences: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { chat, me } = chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).get(
      '/agents/chatPreferences',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: "Get the caller's chat preferences",
        operationId: 'agentsGetChatPreferences',
        ...cliRoute({ command: 'conversation preferences get' }),
        responses: {
          200: dataResponse(ChatDefaultAgentSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) =>
        context.json({ data: await chat.preferences(me(context)) }),
    );
  });

export default agentsGetChatPreferences;
