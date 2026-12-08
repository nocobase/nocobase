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

import {
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
type Agents = chatRoutes.Agents;
const {
  ChatSettingsPatchSchema,
  forbidden,
  domainRouter,
  tags,
  ChatSettingsSchema,
} = chatRoutes;

type AdminEnv = chatRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { chat, me } = chatRoutes.chatRequestHelpers(services);

  return router.patch(
    '/agents/chatSettings',
    guard,
    async (context, next) => {
      if (!(await context.get('caller').can('agents.agents', 'manage')))
        throw forbidden('This needs agents.agents manage permission.');
      await next();
    },
    describeRoute({
      tags,
      summary: "Update the team's chat settings",
      operationId: 'agentsUpdateChatSettings',
      ...cliRoute({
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
        data: await chat.updateSettings(me(context), context.req.valid('json')),
      }),
  );
}
/** PATCH /api/agents/chatSettings. */
const agentsUpdateChatSettings: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsUpdateChatSettings;
