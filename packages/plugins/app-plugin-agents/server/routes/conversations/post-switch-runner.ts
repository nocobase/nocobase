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

/** POST /api/agents/conversations/:conversationId/switchRunner. */
const agentsSwitchConversationRunner: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { conversations, me, conversationParam, conversationId } =
      chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).post(
      '/agents/conversations/:conversationId/switchRunner',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: 'Unbind a conversation from its runner',
        operationId: 'agentsSwitchConversationRunner',
        description:
          "Owner only. The next run goes to whichever eligible runner takes it first, which binds the conversation and starts a fresh session with the conversation's history; queued runs wait for it. The old working directory is left to the old runner's cleanup.",
        ...cliRoute({
          command: 'conversation switch-runner',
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
      async (context) =>
        context.json({
          data: await conversations.switchRunner(
            me(context),
            conversationId(context),
          ),
        }),
    );
  });

export default agentsSwitchConversationRunner;
