import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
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
const { domainRouter, tags, ConversationLinkParams } = chatRoutes;
type AdminEnv = chatRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { conversations, me } = chatRoutes.chatRequestHelpers(services);

  return router.delete(
    '/agents/conversations/:conversationId/links/:linkId',
    guard,
    describeRoute({
      tags,
      summary: 'Untie a record from a conversation',
      operationId: 'agentsDeleteConversationLink',
      ...cliRoute({
        command: 'conversation link remove',
        args: ['conversationId', 'linkId'],
        flags: { conversationId: { name: 'conversation' } },
      }),
      description: 'Owner only.',
      responses: {
        204: emptyResponse(),
        404: apiErrorResponse(
          404,
          "The conversation or the link does not exist, or is not the caller's.",
        ),
        ...apiErrorResponses,
      },
    }),
    apiValidator('param', ConversationLinkParams),
    async (context) => {
      const { conversationId: id, linkId } = context.req.valid('param');
      await conversations.links.remove(me(context), id, linkId);
      return context.body(null, 204);
    },
  );
}
/** DELETE /api/agents/conversations/:conversationId/links/:linkId. */
const agentsDeleteConversationLink: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsDeleteConversationLink;
