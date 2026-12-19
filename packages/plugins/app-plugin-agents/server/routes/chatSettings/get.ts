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
  personOrRunSecurity,
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, ChatSettingsSchema } = chatRoutes;

/** GET /api/settings/agents/chatSettings. */
const agentsGetChatSettings: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { chat } = chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).get(
      '/settings/agents/chatSettings',
      agentsGuards(container).settings('agents.agents', 'read'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: "Get the team's chat settings",
        operationId: 'agentsGetChatSettings',
        ...cliRoute({
          action: 'agents.agents/read',
          command: 'conversation settings get',
        }),
        description: 'Requires agents.agents read.',
        responses: {
          200: dataResponse(ChatSettingsSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) => context.json({ data: await chat.settings() }),
    );
  });

export default agentsGetChatSettings;
