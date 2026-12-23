import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

import {
  personOrRunSecurity,
  errorHandler,
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { ChatSettingsPatchSchema, forbidden, tags, ChatSettingsSchema } =
  chatRoutes;

/** PATCH /api/agents/chatSettings. */
const agentsUpdateChatSettings: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { chat, me } = chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).patch(
      '/agents/chatSettings',
      agentsGuards(container).personOrScopedKey,
      async (context, next) => {
        if (!(await context.get('caller').can('agents.agents', 'manage')))
          throw forbidden('This needs agents.agents manage permission.');
        await next();
      },
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: "Update the team's chat settings",
        operationId: 'agentsUpdateChatSettings',
        ...cliRoute({
          action: 'agents.agents/manage',
          command: 'conversation settings update',
          flags: {
            defaultAgentId: { name: 'default-agent' },
          },
        }),
        description:
          "Sets the team's default chat agent, an enabled agent everyone may chat with (400 `AGENT_CHAT_LIMITED` for one limited to roles). Needs `agents.agents` manage.",
        responses: {
          200: dataResponse(ChatSettingsSchema),
          ...apiErrorResponses,
        },
      }),
      apiValidator('json', ChatSettingsPatchSchema),
      async (context) =>
        context.json({
          data: await chat.updateSettings(
            me(context),
            context.req.valid('json'),
          ),
        }),
    );
  });

export default agentsUpdateChatSettings;
