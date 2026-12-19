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

const UpdateConfigSchema = z.strictObject({
  config: ConfigInput.extend({
    refreshModels: z
      .literal(true)
      .optional()
      .describe(
        'Refresh an idle native conversation’s model list when it was recorded as scope-derived. Send alone in config, with optional top-level selectedModel.',
      ),
  }).superRefine((config, context) => {
    if (config.refreshModels && Object.keys(config).length > 1)
      context.addIssue({
        code: 'custom',
        path: ['refreshModels'],
        message: 'A model refresh must be the only configuration option.',
      });
  }),
  selectedModel: SelectedModel.optional(),
});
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
          'Running configuration is frozen. An explicit model refresh updates only the allowed model list and the selected model, atomically.',
        responses: { 200: dataResponse(ConfigOutput), ...apiErrorResponses },
      }),
      conversationParam,
      apiValidator('json', UpdateConfigSchema),
      async (context) => {
        const input = context.req.valid('json');
        const id = conversationId(context);
        const { refreshModels, ...overrides } = input.config;
        // The native backend checks that the saved model list came from scopes.
        const options = refreshModels
          ? { refreshModels }
          : {
              ...overrides,
              ...(await requireConversationChatAgent(
                context,
                id,
                input.selectedModel,
                overrides,
              )),
            };
        const config = await services.onlineAgent.configure(
          trusted(context),
          id,
          options,
          input.selectedModel,
          'http',
        );
        return context.json({ data: config });
      },
    );
    return router;
  });

export default agentsUpdateConversationConfig;
