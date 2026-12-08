import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  describeRoute,
} from '@nocobase/app-server/router';
import type { Hono, MiddlewareHandler } from 'hono';

import {
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const {
  createUIMessageStreamResponse,
  invalid,
  domainRouter,
  tags,
  ApprovalSchema,
} = chatRoutes;
type Agents = chatRoutes.Agents;

type AdminEnv = chatRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { trusted, conversationParam, conversationId } =
    chatRoutes.chatRequestHelpers(services);

  return router.post(
    '/agents/conversations/:conversationId/approval',
    guard,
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
}
/** POST /api/agents/conversations/:conversationId/approval. */
const agentsRespondConversationApproval: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsRespondConversationApproval;
