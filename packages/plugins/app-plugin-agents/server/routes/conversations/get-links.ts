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

import { z } from 'zod';
import {
  errorHandler,
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, ConversationLinkSchema, noConversation } = chatRoutes;

/** GET /api/agents/conversations/:conversationId/links. */
const agentsListConversationLinks: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { conversations, me, conversationParam, conversationId } =
      chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).get(
      '/agents/conversations/:conversationId/links',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: "List a conversation's links",
        operationId: 'agentsListConversationLinks',
        ...cliRoute({
          command: 'conversation link list',
          args: ['conversationId'],
          flags: { conversationId: { name: 'conversation' } },
          columns: ['id', 'kind', 'targetId', 'view.key', 'view.title'],
        }),
        description:
          'Owner only. What the conversation is tied to, oldest first, as the application resolves each record for the caller; a bounded list.',
        responses: {
          200: listResponse(
            ConversationLinkSchema,
            z.object({ total: z.number().int() }),
          ),
          404: noConversation,
          ...apiErrorResponses,
        },
      }),
      conversationParam,
      async (context) => {
        context.header('Cache-Control', 'private, no-store');
        const items = await conversations.links.list(
          me(context),
          conversationId(context),
        );
        return context.json({ data: items, meta: { total: items.length } });
      },
    );
  });

export default agentsListConversationLinks;
