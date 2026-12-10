import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

import { z } from 'zod';
import {
  errorHandler,
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, ConversationDetailSchema, noConversation, conversationConflict } =
  chatRoutes;

/** POST /api/agents/conversations/:conversationId/switchAgent. */
const agentsSwitchConversationAgent: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const {
      conversations,
      me,
      mayChatWith,
      conversationParam,
      conversationId,
    } = chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).post(
      '/agents/conversations/:conversationId/switchAgent',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: 'Change a Runner conversation’s agent',
        operationId: 'agentsSwitchConversationAgent',
        ...cliRoute(false),
        description:
          'Owner only. Select an enabled, callable Runner Agent the caller may chat with (403 otherwise) once all pending work has ended. History and task links stay; the next message starts a fresh tool session with the new agent. No run is cancelled or automatically started.',
        responses: {
          200: dataResponse(ConversationDetailSchema),
          409: conversationConflict(
            'The conversation has pending work or has been archived.',
          ),
          404: noConversation,
          ...apiErrorResponses,
        },
      }),
      conversationParam,
      apiValidator(
        'json',
        z.strictObject({ agentId: z.string().trim().min(1).max(64) }),
      ),
      async (context) => {
        const { agentId } = context.req.valid('json');
        await mayChatWith(context, agentId);
        return context.json({
          data: await conversations.switchAgent(
            me(context),
            conversationId(context),
            agentId,
          ),
        });
      },
    );
  });

export default agentsSwitchConversationAgent;
