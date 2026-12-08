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
  ChatPreferencesPatchSchema,
  domainRouter,
  tags,
  ChatDefaultAgentSchema,
} = chatRoutes;

type AdminEnv = chatRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { chat, me, mayChatWith } = chatRoutes.chatRequestHelpers(services);

  return router.patch(
    '/agents/chatPreferences',
    guard,
    describeRoute({
      tags,
      summary: "Update the caller's chat preferences",
      operationId: 'agentsUpdateChatPreferences',
      ...cliRoute({
        command: 'conversation preferences update',
        flags: {
          defaultAgentId: { name: 'default-agent' },
          runnerPreference: { name: 'runner-preference' },
        },
      }),
      description:
        "Sets the caller's own default chat agent, one they may chat with (403 otherwise), and which kind of runner their runs go to first. The runner preference applies to runs queued after the change.",
      responses: {
        200: dataResponse(ChatDefaultAgentSchema),
        ...apiErrorResponses,
      },
    }),
    apiValidator('json', ChatPreferencesPatchSchema),
    async (context) => {
      const patch = context.req.valid('json');
      // A person's default is an agent they may chat with.
      await mayChatWith(context, patch.defaultAgentId);
      return context.json({
        data: await chat.updatePreferences(me(context), patch),
      });
    },
  );
}
/** PATCH /api/agents/chatPreferences. */
const agentsUpdateChatPreferences: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsUpdateChatPreferences;
