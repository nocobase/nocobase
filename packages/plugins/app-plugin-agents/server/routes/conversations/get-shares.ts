import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, noConversation } = chatRoutes;

/** GET /api/agents/conversations/:conversationId/shares. */
const agentsListConversationShares: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const {
      conversations,
      me,
      conversationParam,
      conversationId,
      ShareSchema,
    } = chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).get(
      '/agents/conversations/:conversationId/shares',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: 'List conversation snapshots as the owner',
        operationId: 'agentsListConversationShares',
        ...cliRoute(false),
        responses: {
          200: listResponse(ShareSchema),
          404: noConversation,
          ...apiErrorResponses,
        },
      }),
      conversationParam,
      async (c) => {
        c.header('Cache-Control', 'private, no-store');
        const data = await conversations.shares.list(me(c), conversationId(c));
        return c.json({ data, meta: { total: data.length } });
      },
    );
  });

export default agentsListConversationShares;
