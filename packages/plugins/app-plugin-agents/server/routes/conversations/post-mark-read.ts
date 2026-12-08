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
const { domainRouter, tags, ConversationDetailSchema, noConversation } =
  chatRoutes;
type AdminEnv = chatRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { conversations, me, conversationParam, conversationId } =
    chatRoutes.chatRequestHelpers(services);

  return router.post(
    '/agents/conversations/:conversationId/markRead',
    guard,
    describeRoute({
      tags,
      summary: 'Mark a conversation read',
      operationId: 'agentsMarkConversationRead',
      description: "Marks the conversation's messages read for the caller.",
      ...cliRoute(false),
      responses: {
        200: dataResponse(ConversationDetailSchema),
        404: noConversation,
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    async (context) =>
      context.json({
        data: await conversations.markRead(
          me(context),
          conversationId(context),
        ),
      }),
  );
}
/** POST /api/agents/conversations/:conversationId/markRead. */
const agentsMarkConversationRead: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsMarkConversationRead;
