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

import { z } from 'zod';
import {
  errorHandler,
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, noConversation } = chatRoutes;

/** GET /api/agents/conversations/:conversationId/runners. */
const agentsConversationRunners: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { conversations, me, conversationParam, conversationId } =
      chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).get(
      '/agents/conversations/:conversationId/runners',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: 'List eligible conversation runtimes',
        operationId: 'agentsConversationRunners',
        ...cliRoute(false),
        description:
          'Owner only. Online runtimes allowed to run this conversation’s current Agent and project.',
        responses: {
          200: dataResponse(
            z.array(
              z.object({
                id: z.string(),
                name: z.string().nullable(),
                status: z.enum(['online', 'offline', 'revoked', 'missing']),
              }),
            ),
          ),
          404: noConversation,
          ...apiErrorResponses,
        },
      }),
      conversationParam,
      async (context) =>
        context.json({
          data: await conversations.runners(
            me(context),
            conversationId(context),
          ),
        }),
    );
  });

export default agentsConversationRunners;
