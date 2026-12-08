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

import {
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
type Agents = chatRoutes.Agents;
const { domainRouter, tags, noConversation } = chatRoutes;
type AdminEnv = chatRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { conversations, me, conversationParam, conversationId, ShareSchema } =
    chatRoutes.chatRequestHelpers(services);

  return router.get(
    '/agents/conversations/:conversationId/shares',
    guard,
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
      return c.json({
        data: await conversations.shares.list(me(c), conversationId(c)),
      });
    },
  );
}
/** GET /api/agents/conversations/:conversationId/shares. */
const agentsListConversationShares: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsListConversationShares;
