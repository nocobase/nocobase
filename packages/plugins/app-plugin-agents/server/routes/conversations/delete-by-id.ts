import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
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
const { domainRouter, tags, noConversation } = chatRoutes;
type AdminEnv = chatRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { conversations, me, conversationParam, conversationId } =
    chatRoutes.chatRequestHelpers(services);

  return router.delete(
    '/agents/conversations/:conversationId',
    guard,
    describeRoute({
      tags,
      summary: 'Delete a conversation',
      operationId: 'agentsDeleteConversation',
      ...cliRoute({
        command: 'conversation delete',
        identities: ['person'],
        args: ['conversationId'],
        flags: { conversationId: { name: 'conversation' } },
      }),
      description:
        "Owner-only, for good: the conversation's open runs are cancelled, its messages, files, links and kept sessions are deleted, its inbox notices are settled, and runners remove its working directories and session files on their next report.",
      responses: {
        204: emptyResponse(),
        404: noConversation,
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    async (context) => {
      await conversations.delete(me(context), conversationId(context));
      return context.body(null, 204);
    },
  );
}
/** DELETE /api/agents/conversations/:conversationId. */
const agentsDeleteConversation: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsDeleteConversation;
