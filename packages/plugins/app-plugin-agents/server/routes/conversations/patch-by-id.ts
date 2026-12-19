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

import {
  errorHandler,
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const {
  personOrRunSecurity,
  tags,
  ConversationDetailSchema,
  noConversation,
  PatchSchema,
} = chatRoutes;

/** PATCH /api/agents/conversations/:conversationId. */
const agentsUpdateConversation: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { conversations, me, conversationParam } =
      chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).patch(
      '/agents/conversations/:conversationId',
      agentsGuards(container).personOrOnlineAgent,
      describeRoute({
        tags,
        security: personOrRunSecurity,
        description:
          'Owner-only update. The runToken scheme accepts OnlineAgent execution credentials, or other issued credentials admitted by the application. Other scoped credentials are refused.',
        summary: 'Rename or archive a conversation',
        operationId: 'agentsUpdateConversation',
        ...cliRoute({
          command: 'conversation update',
          bodyFile: 'file',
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
      apiValidator('json', PatchSchema),
      async (context) =>
        context.json({
          data: await conversations.update(
            me(context),
            context.req.valid('param').conversationId,
            context.req.valid('json'),
          ),
        }),
    );
  });

export default agentsUpdateConversation;
