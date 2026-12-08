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
const { personOrRunSecurity, tags, ConversationDetailSchema, noConversation } =
  chatRoutes;

/** GET /api/agents/conversations/:conversationId. */
const agentsGetConversation: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { conversations, me, conversationParam } =
      chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).get(
      '/agents/conversations/:conversationId',
      agentsGuards(container).personOrOnlineAgent,
      describeRoute({
        tags,
        security: personOrRunSecurity,
        description:
          'The owner reads the live conversation; a named recipient reads only snapshot metadata. The runToken scheme accepts OnlineAgent execution credentials, or other issued credentials admitted by the application. Other scoped credentials are refused.',
        summary: 'Get a conversation',
        operationId: 'agentsGetConversation',
        ...cliRoute({
          command: 'conversation get',
          identities: ['person'],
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
        context.header('Cache-Control', 'private, no-store');
        return context.json({
          data: await conversations.get(
            me(context),
            context.req.valid('param').conversationId,
          ),
        });
      },
    );
  });

export default agentsGetConversation;
