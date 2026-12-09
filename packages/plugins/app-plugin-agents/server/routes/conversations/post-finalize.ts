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

import { z } from 'zod';
import {
  errorHandler,
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, ConversationDetailSchema } = chatRoutes;

/** POST /api/agents/conversations/:conversationId/finalize. */
const agentsFinalizeConversation: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { conversations, me, trusted, conversationParam, conversationId } =
      chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).post(
      '/agents/conversations/:conversationId/finalize',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: 'Retry response persistence without executing again',
        operationId: 'agentsFinalizeConversation',
        ...cliRoute(false),
        responses: {
          200: dataResponse(ConversationDetailSchema),
          ...apiErrorResponses,
        },
      }),
      conversationParam,
      apiValidator('json', z.strictObject({})),
      async (context) => {
        const id = conversationId(context);
        const agent = await services.onlineAgent.realtime(trusted(context), {
          sessionId: id,
        });
        await agent.retryFinalization();
        return context.json({ data: await conversations.get(me(context), id) });
      },
    );
  });

export default agentsFinalizeConversation;
