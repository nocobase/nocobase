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
const { domainRouter, tags, noConversation } = chatRoutes;
type AdminEnv = chatRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { conversations, me, conversationParam, conversationId } =
    chatRoutes.chatRequestHelpers(services);

  return router.get(
    '/agents/conversations/:conversationId/shareCandidates',
    guard,
    describeRoute({
      tags,
      summary: 'List snapshot recipients available to the owner',
      operationId: 'agentsConversationShareCandidates',
      ...cliRoute(false),
      responses: {
        200: listResponse(z.object({ id: z.string(), name: z.string() })),
        404: noConversation,
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    async (c) =>
      c.json({
        data: await conversations.shares.candidates(me(c), conversationId(c)),
      }),
  );
}
/** GET /api/agents/conversations/:conversationId/shareCandidates. */
const agentsConversationShareCandidates: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsConversationShareCandidates;
