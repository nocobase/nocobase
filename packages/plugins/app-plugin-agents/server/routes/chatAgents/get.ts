import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, ChatAgentSchema, ChatAgentsMetaSchema } = chatRoutes;

/** GET /api/agents/chatAgents. */
const agentsListChatAgents: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { me } = chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).get(
      '/agents/chatAgents',
      agentsGuards(container).person,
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
  });

export default agentsListChatAgents;
