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

/** POST /api/agents/conversations/:conversationId/stop. */
const agentsStopConversation: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { conversations, me, trusted, conversationParam, conversationId } =
      chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).post(
      '/agents/conversations/:conversationId/stop',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: "Stop a conversation's agent",
        operationId: 'agentsStopConversation',
        description:
          'Processes a cancellation request. The returned execution may remain running until actual termination and canonical history synchronization; request success does not mean the agent has stopped.',
        ...cliRoute({
          command: 'conversation stop',
          args: ['conversationId'],
          flags: { conversationId: { name: 'conversation' } },
        }),
        responses: {
          200: dataResponse(ConversationDetailSchema),
          404: noConversation,
          ...apiErrorResponses,
        },
      }),
      conversationParam,
      async (context) => {
        const data = await (async () => {
          const id = conversationId(context);
          const detail = await conversations.get(me(context), id);
          if (!detail.execution) return conversations.stop(me(context), id);
          const agent = await services.onlineAgent.realtime(trusted(context), {
            sessionId: id,
          });
          await agent.abort();
          return conversations.get(me(context), id);
        })();
        return context.json({ data });
      },
    );
  });

export default agentsStopConversation;
