import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  describeRoute,
  emptyResponse,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, ConversationMessageParams, noConversation } = chatRoutes;

/** POST /api/agents/conversations/:conversationId/messages/:messageId/withdraw. */
const agentsWithdrawConversationMessage: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { conversations, me } = chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).post(
      '/agents/conversations/:conversationId/messages/:messageId/withdraw',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: 'Withdraw a queued message',
        operationId: 'agentsWithdrawConversationMessage',
        ...cliRoute({
          command: 'conversation message withdraw',
          args: ['conversationId', 'messageId'],
          flags: {
            conversationId: { name: 'conversation' },
            messageId: { name: 'message' },
          },
        }),
        description:
          'Takes back a queued message or an initial queued turn, as long as its runner has not claimed it: it stays in the history, marked withdrawn, and the agent never sees it. Once the runner has it: `400` `CONVERSATION_CONFLICT` with `metadata.reason` `messageTaken`.',
        responses: {
          204: emptyResponse(),
          400: apiErrorResponse(
            400,
            'The agent already has the message (`CONVERSATION_CONFLICT`, `messageTaken`).',
          ),
          404: noConversation,
          ...apiErrorResponses,
        },
      }),
      apiValidator('param', ConversationMessageParams),
      async (context) => {
        const { conversationId: id, messageId } = context.req.valid('param');
        await conversations.withdraw(me(context), id, messageId);
        return context.body(null, 204);
      },
    );
  });

export default agentsWithdrawConversationMessage;
