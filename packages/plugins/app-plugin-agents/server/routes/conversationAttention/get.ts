import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import type { Hono, MiddlewareHandler } from 'hono';

import {
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
type Agents = chatRoutes.Agents;
const { domainRouter, tags, ConversationAttentionSchema } = chatRoutes;
type AdminEnv = chatRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { conversations, me } = chatRoutes.chatRequestHelpers(services);

  return router.get(
    '/agents/conversationAttention',
    guard,
    describeRoute({
      tags,
      summary: "Count the caller's conversations that wait for them",
      operationId: 'agentsGetConversationAttention',
      ...cliRoute(false),
      description:
        "Of the caller's open conversations in the chat list: how many are unread, and how many need them (a reply, a failure, a question).",
      responses: {
        200: dataResponse(ConversationAttentionSchema),
        ...apiErrorResponses,
      },
    }),
    async (context) =>
      context.json({ data: await conversations.attention(me(context)) }),
  );
}
/** GET /api/agents/conversationAttention. */
const agentsGetConversationAttention: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsGetConversationAttention;
