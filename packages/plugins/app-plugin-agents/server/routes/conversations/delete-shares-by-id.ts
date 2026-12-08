import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  describeRoute,
  emptyResponse,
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

  const { conversations, me, ShareParams } =
    chatRoutes.chatRequestHelpers(services);

  return router.delete(
    '/agents/conversations/:conversationId/shares/:userId',
    guard,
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
}
/** DELETE /api/agents/conversations/:conversationId/shares/:userId. */
const agentsRevokeConversationShare: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsRevokeConversationShare;
