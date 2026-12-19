import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  describeRoute,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { createUIMessageStreamResponse, invalid, tags, ApprovalSchema } =
  chatRoutes;

/** POST /api/agents/conversations/:conversationId/approval. */
const agentsRespondConversationApproval: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { trusted, conversationParam, conversationId } =
      chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).post(
      '/agents/conversations/:conversationId/approval',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: 'Respond to a native SDK tool approval',
        operationId: 'agentsRespondConversationApproval',
        ...cliRoute(false),
        description:
          'Only the SDK approval response is accepted. The server binds it to the owner, execution, message and real pending tool call. Duplicate, expired and concurrent responses are rejected without executing tools again.',
        responses: {
          200: {
            description: 'Standard SDK UI message continuation stream.',
            content: { 'text/event-stream': { schema: { type: 'string' } } },
          },
          ...apiErrorResponses,
        },
      }),
      conversationParam,
      apiValidator('json', ApprovalSchema),
      async (context) => {
        const agent = await services.onlineAgent.realtime(trusted(context), {
          sessionId: conversationId(context),
        });
        await agent.approve(context.req.valid('json'));
        const stream = await agent.receive();
        if (!stream)
          throw invalid(
            'The accepted continuation requires history reconciliation.',
          );
        return createUIMessageStreamResponse({
          stream,
          headers: {
            'Cache-Control': 'private, no-store',
            'x-online-agent-recovery': services.onlineAgent.recovery,
          },
        });
      },
    );
  });

export default agentsRespondConversationApproval;
