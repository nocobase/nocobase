import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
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
const { domainRouter, tags, noConversation } = chatRoutes;
type AdminEnv = chatRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { conversations, me, ShareSchema, ShareParams } =
    chatRoutes.chatRequestHelpers(services);

  return router.put(
    '/agents/conversations/:conversationId/shares/:userId',
    guard,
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
}
/** PUT /api/agents/conversations/:conversationId/shares/:userId. */
const agentsGrantConversationShare: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsGrantConversationShare;
