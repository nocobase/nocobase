import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, ChatDefaultSchema } = chatRoutes;

/** GET /api/agents/chatSettings. */
const agentsChatGetChatSettings: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { me } = chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).get(
      '/agents/chatSettings',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: "Get the team's chat settings",
        operationId: 'agentsChatGetChatSettings',
        ...cliRoute(false),
        description:
          'Only the effective default among the agents this person may chat with.',
        responses: {
          200: dataResponse(ChatDefaultSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) => {
        const choices = await services.conversations.chatAgents(
          me(context),
          () => context.get('caller').chatAudience(),
        );
        return context.json({
          data: {
            defaultAgentId:
              choices.find((agent) => agent.isSystemDefault)?.id ?? null,
          },
        });
      },
    );
  });

export default agentsChatGetChatSettings;
