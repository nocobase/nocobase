import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import type { Hono, MiddlewareHandler } from 'hono';

import { z } from 'zod';
import {
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
type Agents = chatRoutes.Agents;
const { domainRouter, tags, ConversationLinkSchema, noConversation } =
  chatRoutes;
type AdminEnv = chatRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { conversations, me, conversationParam, conversationId } =
    chatRoutes.chatRequestHelpers(services);

  return router.get(
    '/agents/conversations/:conversationId/links',
    guard,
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
}
/** GET /api/agents/conversations/:conversationId/links. */
const agentsListConversationLinks: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsListConversationLinks;
