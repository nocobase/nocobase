import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  describeRoute,
} from '@nocobase/app-server/router';
import type { Hono, MiddlewareHandler } from 'hono';

import {
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { createUIMessageStreamResponse, domainRouter, tags } = chatRoutes;
type Agents = chatRoutes.Agents;

type AdminEnv = chatRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { trusted, conversationParam, conversationId } =
    chatRoutes.chatRequestHelpers(services);

  return router.get(
    '/agents/conversations/:conversationId/events',
    guard,
    describeRoute({
      tags,
      summary: 'Resume the current OnlineAgent UI stream',
      operationId: 'agentsConversationEvents',
      ...cliRoute(false),
      description:
        'Returns a full standard SDK replay and subsequent chunks when optional shared Redis recovery is configured. Without it, only an unclaimed local live response is available. Execution is never restarted. Missing streams return 204, which does not mean idle or successful: reconcile execution and persisted history. Disconnect never invokes Stop.',
      responses: {
        200: {
          description: 'Standard SDK UI message stream for Native and Runner.',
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
      context.header('x-online-agent-recovery', services.onlineAgent.recovery);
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
}
/** GET /api/agents/conversations/:conversationId/events. */
const agentsConversationEvents: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsConversationEvents;
