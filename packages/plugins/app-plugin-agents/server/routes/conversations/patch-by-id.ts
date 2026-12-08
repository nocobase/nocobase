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
  PatchSchema,
} = chatRoutes;
type AdminEnv = chatRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  personOrOnlineAgent: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { conversations, me, conversationParam } =
    chatRoutes.chatRequestHelpers(services);

  return router.patch(
    '/agents/conversations/:conversationId',
    personOrOnlineAgent,
    describeRoute({
      tags,
      security: personOrRunSecurity,
      description:
        'Owner-only update. The runToken scheme accepts OnlineAgent execution credentials, or other issued credentials admitted by the application. Other scoped credentials are refused.',
      summary: 'Rename or archive a conversation',
      operationId: 'agentsUpdateConversation',
      ...cliRoute({
        command: 'conversation update',
        bodyFile: 'file',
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
    apiValidator('json', PatchSchema),
    async (context) =>
      context.json({
        data: await conversations.update(
          me(context),
          context.req.valid('param').conversationId,
          context.req.valid('json'),
        ),
      }),
  );
}
/** PATCH /api/agents/conversations/:conversationId. */
const agentsUpdateConversation: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).personOrOnlineAgent,
      ) as unknown as Hono,
  );
export default agentsUpdateConversation;
