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

import { z } from 'zod';
import {
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
type Agents = chatRoutes.Agents;
const { domainRouter, tags, ConversationDetailSchema } = chatRoutes;
type AdminEnv = chatRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { conversations, me, trusted, conversationParam, conversationId } =
    chatRoutes.chatRequestHelpers(services);

  return router.post(
    '/agents/conversations/:conversationId/finalize',
    guard,
    describeRoute({
      tags,
      summary: 'Retry response persistence without executing again',
      operationId: 'agentsFinalizeConversation',
      ...cliRoute(false),
      responses: {
        200: dataResponse(ConversationDetailSchema),
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    apiValidator('json', z.strictObject({})),
    async (context) => {
      const id = conversationId(context);
      const agent = await services.onlineAgent.realtime(trusted(context), {
        sessionId: id,
      });
      await agent.retryFinalization();
      return context.json({ data: await conversations.get(me(context), id) });
    },
  );
}
/** POST /api/agents/conversations/:conversationId/finalize. */
const agentsFinalizeConversation: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsFinalizeConversation;
