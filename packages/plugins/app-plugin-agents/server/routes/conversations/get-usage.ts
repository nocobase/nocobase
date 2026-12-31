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
const { tags, ConversationUsageSchema, noConversation } = chatRoutes;

/** GET /api/agents/conversations/:conversationId/usage. */
const agentsGetConversationUsage: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { conversations, me, conversationParam, conversationId } =
      chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).get(
      '/agents/conversations/:conversationId/usage',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: "Get a conversation's token usage and estimated cost",
        operationId: 'agentsGetConversationUsage',
        ...cliRoute({
          command: 'conversation usage',
          args: ['conversationId'],
          flags: { conversationId: { name: 'conversation' } },
        }),
        description:
          'Owner only. Returns token totals, including cache writes, an estimate at the current USD model prices, and the latest reported context window.',
        responses: {
          200: dataResponse(ConversationUsageSchema),
          404: noConversation,
          ...apiErrorResponses,
        },
      }),
      conversationParam,
      async (context) =>
        context.json({
          data: await conversations.usage(me(context), conversationId(context)),
        }),
    );
  });

export default agentsGetConversationUsage;
