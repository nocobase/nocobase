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
const { domainRouter, tags, ConversationLinkSchema, noConversation } =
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
    '/agents/conversations/:conversationId/links',
    guard,
    describeRoute({
      tags,
      summary: 'Tie a record to a conversation',
      operationId: 'agentsCreateConversationLink',
      ...cliRoute({
        command: 'conversation link add',
        args: ['conversationId'],
        flags: { conversationId: { name: 'conversation' } },
      }),
      description:
        'Owner only. Ties a record of a kind the application registered, which the caller may see; tying it again answers the existing link.',
      responses: {
        200: dataResponse(ConversationLinkSchema, 'Already tied.'),
        201: dataResponse(ConversationLinkSchema, 'Created.'),
        404: noConversation,
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    apiValidator(
      'json',
      z.strictObject({
        kind: z
          .string()
          .min(1)
          .max(64)
          .meta({ description: 'A link kind the application registered.' }),
        targetId: z
          .string()
          .min(1)
          .max(255)
          .meta({ description: 'The id of the record of that kind.' }),
      }),
    ),
    async (context) => {
      const target = context.req.valid('json');
      const id = conversationId(context);
      // Tying it again answers the existing link, as 200 rather than 201.
      const existed = (await conversations.links.list(me(context), id)).some(
        (link) =>
          link.kind === target.kind && link.targetId === target.targetId,
      );
      const data = await conversations.links.add(me(context), id, target);
      return context.json({ data }, existed ? 200 : 201);
    },
  );
}
/** POST /api/agents/conversations/:conversationId/links. */
const agentsCreateConversationLink: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsCreateConversationLink;
