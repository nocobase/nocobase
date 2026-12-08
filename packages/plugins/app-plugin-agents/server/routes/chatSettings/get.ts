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
const { tags, ChatSettingsSchema } = chatRoutes;

/** GET /api/agents/chatSettings. */
const agentsGetChatSettings: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { chat } = chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).get(
      '/agents/chatSettings',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: "Get the team's chat settings",
        operationId: 'agentsGetChatSettings',
        ...cliRoute({ command: 'conversation settings get' }),
        responses: {
          200: dataResponse(ChatSettingsSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) => context.json({ data: await chat.settings() }),
    );
  });

export default agentsGetChatSettings;
