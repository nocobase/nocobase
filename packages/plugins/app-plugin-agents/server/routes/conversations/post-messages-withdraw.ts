import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  describeRoute,
  emptyResponse,
} from '@nocobase/app-server/router';
import type { Hono, MiddlewareHandler } from 'hono';

import {
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
type Agents = chatRoutes.Agents;
const { domainRouter, tags, ConversationMessageParams, noConversation } =
  chatRoutes;
type AdminEnv = chatRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { conversations, me } = chatRoutes.chatRequestHelpers(services);

  return router.post(
    '/agents/conversations/:conversationId/messages/:messageId/withdraw',
    guard,
    describeRoute({
      tags,
      summary: 'Withdraw a queued message',
      operationId: 'agentsWithdrawConversationMessage',
      ...cliRoute({
        command: 'conversation message withdraw',
        args: ['conversationId', 'messageId'],
        flags: {
          conversationId: { name: 'conversation' },
          messageId: { name: 'message' },
        },
      }),
      description:
        'Takes back a queued message or an initial queued turn, as long as its runner has not claimed it: it stays in the history, marked withdrawn, and the agent never sees it. Once the runner has it: `400` `CONVERSATION_CONFLICT` with `metadata.reason` `messageTaken`.',
      responses: {
        204: emptyResponse(),
        400: apiErrorResponse(
          400,
          'The agent already has the message (`CONVERSATION_CONFLICT`, `messageTaken`).',
        ),
        404: noConversation,
        ...apiErrorResponses,
      },
    }),
    apiValidator('param', ConversationMessageParams),
    async (context) => {
      const { conversationId: id, messageId } = context.req.valid('param');
      await conversations.withdraw(me(context), id, messageId);
      return context.body(null, 204);
    },
  );
}
/** POST /api/agents/conversations/:conversationId/messages/:messageId/withdraw. */
const agentsWithdrawConversationMessage: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsWithdrawConversationMessage;
