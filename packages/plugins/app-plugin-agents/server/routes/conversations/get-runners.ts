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
    '/agents/conversations/:conversationId/runners',
    guard,
    describeRoute({
      tags,
      summary: 'List eligible conversation runtimes',
      operationId: 'agentsConversationRunners',
      ...cliRoute(false),
      description:
        'Owner only. Online runtimes allowed to run this conversation’s current Agent and project.',
      responses: {
        200: dataResponse(
          z.array(
            z.object({
              id: z.string(),
              name: z.string().nullable(),
              status: z.enum(['online', 'offline', 'revoked', 'missing']),
            }),
          ),
        ),
        404: noConversation,
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    async (context) =>
      context.json({
        data: await conversations.runners(me(context), conversationId(context)),
      }),
  );
}
/** GET /api/agents/conversations/:conversationId/runners. */
const agentsConversationRunners: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsConversationRunners;
