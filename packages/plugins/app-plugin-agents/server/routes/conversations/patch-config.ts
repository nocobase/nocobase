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
const { domainRouter, tags, ConfigInput, ConfigOutput, SelectedModel } =
  chatRoutes;
type AdminEnv = chatRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const {
    trusted,
    requireConversationChatAgent,
    conversationParam,
    conversationId,
  } = chatRoutes.chatRequestHelpers(services);

  return router.patch(
    '/agents/conversations/:conversationId/config',
    guard,
    describeRoute({
      tags,
      summary: 'Update idle OnlineAgent configuration',
      operationId: 'agentsUpdateConversationConfig',
      ...cliRoute(false),
      description:
        'Explicit overrides only; running configuration is frozen. The selected model and snapshot update atomically.',
      responses: { 200: dataResponse(ConfigOutput), ...apiErrorResponses },
    }),
    conversationParam,
    apiValidator(
      'json',
      z.strictObject({
        config: ConfigInput,
        selectedModel: SelectedModel.optional(),
      }),
    ),
    async (context) => {
      const input = context.req.valid('json');
      const chatAgentConfig = await requireConversationChatAgent(
        context,
        conversationId(context),
        input.selectedModel,
        input.config,
      );
      const config = await services.onlineAgent.configure(
        trusted(context),
        conversationId(context),
        { ...input.config, ...chatAgentConfig },
        input.selectedModel,
        'http',
      );
      return context.json({ data: config });
    },
  );
}
/** PATCH /api/agents/conversations/:conversationId/config. */
const agentsUpdateConversationConfig: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsUpdateConversationConfig;
