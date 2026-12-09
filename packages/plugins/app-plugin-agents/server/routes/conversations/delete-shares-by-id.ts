import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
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
const { tags, noConversation } = chatRoutes;

/** DELETE /api/agents/conversations/:conversationId/shares/:userId. */
const agentsRevokeConversationShare: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { conversations, me, ShareParams } =
      chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).delete(
      '/agents/conversations/:conversationId/shares/:userId',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: 'Revoke a conversation snapshot',
        operationId: 'agentsRevokeConversationShare',
        ...cliRoute(false),
        description:
          'Owner only. The next recipient read, including attachment download, returns 404.',
        responses: {
          204: emptyResponse(),
          404: noConversation,
          ...apiErrorResponses,
        },
      }),
      apiValidator('param', ShareParams),
      async (c) => {
        const { conversationId: id, userId } = c.req.valid('param');
        await conversations.shares.revoke(me(c), id, userId);
        return c.body(null, 204);
      },
    );
  });

export default agentsRevokeConversationShare;
