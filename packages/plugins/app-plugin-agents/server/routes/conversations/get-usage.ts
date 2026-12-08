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
const { domainRouter, tags, ConversationUsageSchema, noConversation } =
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
    '/agents/conversations/:conversationId/usage',
    guard,
    describeRoute({
      tags,
      summary: "Get a conversation's token usage and estimated cost",
      operationId: 'agentsGetConversationUsage',
      ...cliRoute({
        command: 'conversation usage',
        args: ['conversationId'],
        flags: { conversationId: { name: 'conversation' } },
      }),
      description:
        'Owner only. Returns token totals, including cache writes, an estimate at the current USD model prices, and the latest reported context window.',
      responses: {
        200: dataResponse(ConversationUsageSchema),
        404: noConversation,
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    async (context) =>
      context.json({
        data: await conversations.usage(me(context), conversationId(context)),
      }),
  );
}
/** GET /api/agents/conversations/:conversationId/usage. */
const agentsGetConversationUsage: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsGetConversationUsage;
