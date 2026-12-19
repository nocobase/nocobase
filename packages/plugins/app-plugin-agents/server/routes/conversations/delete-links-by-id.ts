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
const { tags, ConversationLinkParams } = chatRoutes;

/** DELETE /api/agents/conversations/:conversationId/links/:linkId. */
const agentsDeleteConversationLink: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { conversations, me } = chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).delete(
      '/agents/conversations/:conversationId/links/:linkId',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: 'Untie a record from a conversation',
        operationId: 'agentsDeleteConversationLink',
        ...cliRoute({
          command: 'conversation link remove',
          args: ['conversationId', 'linkId'],
          flags: { conversationId: { name: 'conversation' } },
        }),
        description: 'Owner only.',
        responses: {
          204: emptyResponse(),
          404: apiErrorResponse(
            404,
            "The conversation or the link does not exist, or is not the caller's.",
          ),
          ...apiErrorResponses,
        },
      }),
      apiValidator('param', ConversationLinkParams),
      async (context) => {
        const { conversationId: id, linkId } = context.req.valid('param');
        await conversations.links.remove(me(context), id, linkId);
        return context.body(null, 204);
      },
    );
  });

export default agentsDeleteConversationLink;
