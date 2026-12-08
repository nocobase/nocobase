import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import type { Hono, MiddlewareHandler } from 'hono';

import { z } from 'zod';
import {
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
type Agents = chatRoutes.Agents;
const { domainRouter, tags, ConversationDetailSchema, noConversation } =
  chatRoutes;
type AdminEnv = chatRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { conversations, me, conversationParam, conversationId } =
    chatRoutes.chatRequestHelpers(services);

  return router.post(
    '/agents/conversations/:conversationId/markSeen',
    guard,
    describeRoute({
      tags,
      summary: 'Mark a conversation seen up to a message',
      operationId: 'agentsMarkConversationSeen',
      // UI-only: the chat panel marks what the person saw.
      ...cliRoute(false),
      description:
        'Owner only. Moves the read position forward to `seq` (never back): a reply or failure waiting for the owner up to there is settled, a question waits until they write.',
      responses: {
        200: dataResponse(ConversationDetailSchema),
        404: noConversation,
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    apiValidator(
      'json',
      z.strictObject({
        seq: z
          .number()
          .int()
          .min(0)
          .meta({ description: 'The message seq seen up to.' }),
      }),
    ),
    async (context) =>
      context.json({
        data: await conversations.markSeen(
          me(context),
          conversationId(context),
          context.req.valid('json').seq,
        ),
      }),
  );
}
/** POST /api/agents/conversations/:conversationId/markSeen. */
const agentsMarkConversationSeen: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsMarkConversationSeen;
