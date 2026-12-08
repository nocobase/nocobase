import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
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
  forbidden,
  domainRouter,
  tags,
  ConversationMessageParams,
  modelFailureDetailsSchema,
} = chatRoutes;

type AdminEnv = chatRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { conversations, me } = chatRoutes.chatRequestHelpers(services);

  return router.get(
    '/agents/conversations/:conversationId/messages/:messageId/modelFailure',
    guard,
    async (context, next) => {
      if (!(await context.get('caller').can('agents.services', 'manage')))
        throw forbidden('This needs agents.services manage permission.');
      await next();
    },
    describeRoute({
      tags,
      summary: 'Read the model failure details for a conversation message',
      operationId: 'agentsGetConversationModelFailure',
      ...cliRoute(false),
      description:
        'Requires agents.services manage permission and ownership of the conversation. Only the HTTP status and known provider error codes are returned.',
      responses: {
        200: dataResponse(modelFailureDetailsSchema),
        404: apiErrorResponse(
          404,
          'The caller does not own the conversation or the message has no saved model failure details.',
        ),
        ...apiErrorResponses,
      },
    }),
    apiValidator('param', ConversationMessageParams),
    async (context) => {
      const { conversationId, messageId } = context.req.valid('param');
      const data = await conversations.modelFailureDetails(
        me(context),
        conversationId,
        messageId,
      );
      context.header('Cache-Control', 'private, no-store');
      return context.json({ data });
    },
  );
}
/** GET /api/agents/conversations/:conversationId/messages/:messageId/modelFailure. */
const agentsGetConversationModelFailure: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsGetConversationModelFailure;
