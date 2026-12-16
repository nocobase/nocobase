import { Hono } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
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
  adminRoutes,
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, caller } = adminRoutes;

const { ChatDirectoryEntrySchema } = chatRoutes;
/** GET /api/agents. */
const agentsChatListAgents: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const router = new Hono().onError(errorHandler);
    router.get(
      '/agents',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: 'List agents',
        operationId: 'agentsChatListAgents',
        ...cliRoute(false),
        description: 'Enabled agents the signed-in caller may chat with.',
        responses: {
          200: listResponse(ChatDirectoryEntrySchema),
          ...apiErrorResponses,
        },
      }),
      async (context) => {
        const who = caller(context);
        const agents = await services.conversations.chatAgents(who.userId, () =>
          who.chatAudience(),
        );
        const data = agents.map((agent) =>
          ChatDirectoryEntrySchema.parse(agent),
        );
        return context.json({ data, meta: { total: data.length } });
      },
    );
    return router;
  });

export default agentsChatListAgents;
