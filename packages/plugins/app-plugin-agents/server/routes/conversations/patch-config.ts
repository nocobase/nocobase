import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

import { z } from 'zod';
import {
  errorHandler,
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, ConfigInput, ConfigOutput, SelectedModel } = chatRoutes;

/** PATCH /api/agents/conversations/:conversationId/config. */
const agentsUpdateConversationConfig: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const {
      trusted,
      requireConversationChatAgent,
      conversationParam,
      conversationId,
    } = chatRoutes.chatRequestHelpers(services);

    const router = new Hono().onError(errorHandler);
    router.patch(
      '/agents/conversations/:conversationId/config',
      agentsGuards(container).person,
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
    return router;
  });

export default agentsUpdateConversationConfig;
