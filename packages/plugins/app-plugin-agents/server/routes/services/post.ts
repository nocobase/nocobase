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

import {
  personOrRunSecurity,
  errorHandler,
  modelsRoutes,
  agentsGuards,
  modelRoutesOptions,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, ModelServiceSavedSchema, CreateServiceSchema } = modelsRoutes;

/** POST /api/agents/services. */
const agentsCreateModelService: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const agents = container.resolve(agentsToken);
    const options = modelRoutesOptions(container);
    const router = new Hono().onError(errorHandler);
    if (agents.models.enabled === false) return router;
    const { online, allow, addChatAgents, invalidConnection } =
      modelsRoutes.modelsRequestHelpers(agents, options);

    return router.post(
      '/agents/services',
      agentsGuards(container).personOrScopedKey,
      allow('agents.services', 'manage'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Create a model service',
        operationId: 'agentsCreateModelService',
        ...cliRoute({
          action: 'agents.services/manage',
          command: 'service create',
          bodyFile: 'file',
          flags: { apiKey: { prompt: true } },
          examples: ['service create --title OpenAI --provider openai'],
        }),
        description:
          'Needs `agents.services` manage. The key is stored encrypted and never answered. With `addChatAgents`, a Chat Agent is added for each of its chat models (`chatAgents`).',
        responses: {
          201: dataResponse(ModelServiceSavedSchema, 'Created.'),
          400: invalidConnection,
          ...apiErrorResponses,
        },
      }),
      apiValidator('json', CreateServiceSchema),
      async (context) => {
        const { addChatAgents: withAgents, ...input } =
          context.req.valid('json');
        const saved = await online.services.create(input);
        return context.json(
          {
            data: withAgents
              ? await addChatAgents(context.get('caller'), saved.models, saved)
              : saved,
          },
          201,
        );
      },
    );
  });

export default agentsCreateModelService;
