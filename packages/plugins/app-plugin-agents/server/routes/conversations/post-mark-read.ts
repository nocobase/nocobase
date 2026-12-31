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
const { tags, ConversationDetailSchema, noConversation } = chatRoutes;

/** POST /api/agents/conversations/:conversationId/markRead. */
const agentsMarkConversationRead: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { conversations, me, conversationParam, conversationId } =
      chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).post(
      '/agents/conversations/:conversationId/markRead',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: 'Mark a conversation read',
        operationId: 'agentsMarkConversationRead',
        description: "Marks the conversation's messages read for the caller.",
        ...cliRoute(false),
        responses: {
          200: dataResponse(ConversationDetailSchema),
          404: noConversation,
          ...apiErrorResponses,
        },
      }),
      conversationParam,
      async (context) =>
        context.json({
          data: await conversations.markRead(
            me(context),
            conversationId(context),
          ),
        }),
    );
  });

export default agentsMarkConversationRead;
