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
  adminRoutes,
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, caller } = adminRoutes;

const { ChatDirectoryEntrySchema } = chatRoutes;
/** GET /api/agents/:agentId. */
const agentsChatGetAgent: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { agentParam, noAgent } = adminRoutes.adminRequestHelpers(
      services,
      container,
    );

    return new Hono().onError(errorHandler).get(
      '/agents/:agentId',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: 'Get an agent',
        operationId: 'agentsChatGetAgent',
        ...cliRoute(false),
        description: 'Enabled agents the signed-in caller may chat with.',
        responses: {
          200: dataResponse(ChatDirectoryEntrySchema),
          404: noAgent,
          ...apiErrorResponses,
        },
      }),
      agentParam,
      async (context) => {
        const who = caller(context);
        const agents = await services.conversations.chatAgents(who.userId, () =>
          who.chatAudience(),
        );
        const agent = agents.find(
          (item) => item.id === context.req.valid('param').agentId,
        );
        if (!agent) throw adminRoutes.notFound('Agent');
        return context.json({ data: ChatDirectoryEntrySchema.parse(agent) });
      },
    );
  });

export default agentsChatGetAgent;
