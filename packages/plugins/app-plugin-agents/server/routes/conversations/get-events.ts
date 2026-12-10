import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  describeRoute,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { createUIMessageStreamResponse, tags } = chatRoutes;

/** GET /api/agents/conversations/:conversationId/events. */
const agentsConversationEvents: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { trusted, conversationParam, conversationId } =
      chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).get(
      '/agents/conversations/:conversationId/events',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: 'Resume the current OnlineAgent UI stream',
        operationId: 'agentsConversationEvents',
        ...cliRoute(false),
        description:
          'Returns a full standard SDK replay and subsequent chunks when optional shared Redis recovery is configured. Without it, only an unclaimed local live response is available. Execution is never restarted. Missing streams return 204, which does not mean idle or successful: reconcile execution and persisted history. Disconnect never invokes Stop.',
        responses: {
          200: {
            description:
              'Standard SDK UI message stream for Native and Runner.',
            content: { 'text/event-stream': { schema: { type: 'string' } } },
          },
          204: { description: 'No current stream; read saved history.' },
          ...apiErrorResponses,
        },
      }),
      conversationParam,
      async (context) => {
        const agent = await services.onlineAgent.realtime(trusted(context), {
          sessionId: conversationId(context),
        });
        context.header('Cache-Control', 'private, no-store');
        context.header(
          'x-online-agent-recovery',
          services.onlineAgent.recovery,
        );
        const events = await agent.receive();
        if (!events) return context.body(null, 204);
        return createUIMessageStreamResponse({
          stream: events,
          headers: {
            'Cache-Control': 'private, no-store',
            'x-online-agent-recovery': services.onlineAgent.recovery,
          },
        });
      },
    );
  });

export default agentsConversationEvents;
