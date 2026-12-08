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
const { domainRouter, tags, ConfigOutput } = chatRoutes;
type AdminEnv = chatRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { trusted, conversationParam, conversationId } =
    chatRoutes.chatRequestHelpers(services);

  return router.get(
    '/agents/conversations/:conversationId/config',
    guard,
    describeRoute({
      tags,
      summary: 'Read the saved OnlineAgent configuration',
      operationId: 'agentsGetConversationConfig',
      ...cliRoute(false),
      responses: {
        200: dataResponse(ConfigOutput),
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    async (context) => {
      const config = await services.onlineAgent.configuration(
        trusted(context),
        conversationId(context),
      );
      return context.json({ data: config });
    },
  );
}
/** GET /api/agents/conversations/:conversationId/config. */
const agentsGetConversationConfig: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsGetConversationConfig;
