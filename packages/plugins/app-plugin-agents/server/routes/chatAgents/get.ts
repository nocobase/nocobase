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
const { domainRouter, tags, ChatAgentSchema, ChatAgentsMetaSchema } =
  chatRoutes;
type AdminEnv = chatRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { me } = chatRoutes.chatRequestHelpers(services);

  return router.get(
    '/agents/chatAgents',
    guard,
    describeRoute({
      tags,
      summary: 'List the agents the caller may chat with',
      operationId: 'agentsListChatAgents',
      // UI-only: the chat panel's agent picker; `agent list` lists the same agents.
      ...cliRoute(false),
      description:
        'With whether each can answer now. Agents limited to roles the caller has none of are left out (`Agent.chatRoles`). `meta.chatAgentsAvailable` says whether the caller can start a Chat Agent conversation.',
      responses: {
        200: listResponse(ChatAgentSchema, ChatAgentsMetaSchema),
        ...apiErrorResponses,
      },
    }),
    async (context) => {
      // Agents limited to roles the caller has none of are left out; the roles are read only when one is limited.
      const data = await services.conversations.chatAgents(me(context), () =>
        context.get('caller').chatAudience(),
      );
      return context.json({
        data,
        meta: {
          total: data.length,
          chatAgentsAvailable: data.some((agent) => agent.mode === 'online'),
        },
      });
    },
  );
}
/** GET /api/agents/chatAgents. */
const agentsListChatAgents: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsListChatAgents;
