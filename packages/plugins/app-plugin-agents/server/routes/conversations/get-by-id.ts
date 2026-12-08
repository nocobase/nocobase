import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import type { Hono, MiddlewareHandler } from 'hono';

import {
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
type Agents = chatRoutes.Agents;
const {
  domainRouter,
  personOrRunSecurity,
  tags,
  ConversationDetailSchema,
  noConversation,
} = chatRoutes;
type AdminEnv = chatRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  personOrOnlineAgent: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { conversations, me, conversationParam } =
    chatRoutes.chatRequestHelpers(services);

  return router.get(
    '/agents/conversations/:conversationId',
    personOrOnlineAgent,
    describeRoute({
      tags,
      security: personOrRunSecurity,
      description:
        'The owner reads the live conversation; a named recipient reads only snapshot metadata. The runToken scheme accepts OnlineAgent execution credentials, or other issued credentials admitted by the application. Other scoped credentials are refused.',
      summary: 'Get a conversation',
      operationId: 'agentsGetConversation',
      ...cliRoute({
        command: 'conversation get',
        identities: ['person'],
        args: ['conversationId'],
        flags: { conversationId: { name: 'conversation' } },
      }),
      responses: {
        200: dataResponse(ConversationDetailSchema),
        404: noConversation,
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    async (context) => {
      context.header('Cache-Control', 'private, no-store');
      return context.json({
        data: await conversations.get(
          me(context),
          context.req.valid('param').conversationId,
        ),
      });
    },
  );
}
/** GET /api/agents/conversations/:conversationId. */
const agentsGetConversation: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).personOrOnlineAgent,
      ) as unknown as Hono,
  );
export default agentsGetConversation;
