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
const { tags, noConversation } = chatRoutes;

/** PUT /api/agents/conversations/:conversationId/shares/:userId. */
const agentsGrantConversationShare: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { conversations, me, ShareSchema, ShareParams } =
      chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).put(
      '/agents/conversations/:conversationId/shares/:userId',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: 'Share the latest finished conversation snapshot',
        operationId: 'agentsGrantConversationShare',
        ...cliRoute(false),
        description:
          'Owner only. Repeating advances the cutoff to the latest finished turn. The recipient must belong to the application-provided scope.',
        responses: {
          200: dataResponse(ShareSchema),
          404: noConversation,
          ...apiErrorResponses,
        },
      }),
      apiValidator('param', ShareParams),
      async (c) => {
        const { conversationId: id, userId } = c.req.valid('param');
        return c.json({
          data: await conversations.shares.grant(me(c), id, userId),
        });
      },
    );
  });

export default agentsGrantConversationShare;
