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
const { tags, ConversationAttentionSchema } = chatRoutes;

/** GET /api/agents/conversationAttention. */
const agentsGetConversationAttention: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { conversations, me } = chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).get(
      '/agents/conversationAttention',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: "Count the caller's conversations that wait for them",
        operationId: 'agentsGetConversationAttention',
        ...cliRoute(false),
        description:
          "Of the caller's open conversations in the chat list: how many are unread, and how many need them (a reply, a failure, a question).",
        responses: {
          200: dataResponse(ConversationAttentionSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) =>
        context.json({ data: await conversations.attention(me(context)) }),
    );
  });

export default agentsGetConversationAttention;
