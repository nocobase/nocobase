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
const {
  createUIMessageStreamResponse,
  invalid,
  tags,
  OnlineAgentResendSchema,
  noConversation,
} = chatRoutes;

/** POST /api/agents/conversations/:conversationId/resend. */
const agentsResendConversationMessage: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const {
      trusted,
      requireConversationChatAgent,
      conversationParam,
      conversationId,
    } = chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).post(
      '/agents/conversations/:conversationId/resend',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: 'Resend an existing user message',
        operationId: 'agentsResendConversationMessage',
        ...cliRoute(false),
        description:
          'Native only. Updates the user input in place and permanently deletes all later messages in the admission transaction. Retains original attachments and context. Business effects are not reversed. Unknown responses must not be automatically retried.',
        responses: {
          200: {
            description: 'Standard SDK UI message stream.',
            content: { 'text/event-stream': { schema: { type: 'string' } } },
          },
          404: noConversation,
          ...apiErrorResponses,
        },
      }),
      conversationParam,
      apiValidator('json', OnlineAgentResendSchema),
      async (context) => {
        await requireConversationChatAgent(
          context,
          conversationId(context),
          undefined,
        );
        const agent = await services.onlineAgent.realtime(trusted(context), {
          sessionId: conversationId(context),
        });
        await agent.resend(context.req.valid('json'));
        const stream = await agent.receive();
        if (!stream)
          throw invalid(
            'The accepted response requires history reconciliation.',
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

export default agentsResendConversationMessage;
