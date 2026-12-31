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
  errorHandler,
  personOrRunSecurity,
  modelsRoutes,
  agentsGuards,
  modelRoutesOptions,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, ModelCheckSchema, ModelRefSchema } = modelsRoutes;

/** POST /api/agents/checkModel. */
const agentsCheckModel: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const agents = container.resolve(agentsToken);
    const options = modelRoutesOptions(container);
    const router = new Hono().onError(errorHandler);
    if (agents.models.enabled === false) return router;
    const { online, allow } = modelsRoutes.modelsRequestHelpers(
      agents,
      options,
    );

    return router.post(
      '/agents/checkModel',
      agentsGuards(container).personOrScopedKey,
      allow('agents.agents', 'read'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Check that a model answers',
        operationId: 'agentsCheckModel',
        ...cliRoute({
          action: 'agents.agents/read',
          command: 'model check',
          flags: { modelService: { name: 'service' } },
          examples: ['model check --service openai --model gpt-5'],
        }),
        description:
          'Asks a model of a saved model service for a short answer. Needs `agents.agents` read. A model that does not answer is `ok: false` with the reason, not an error.',
        responses: {
          200: dataResponse(ModelCheckSchema),
          ...apiErrorResponses,
        },
      }),
      apiValidator('json', ModelRefSchema),
      async (context) =>
        context.json({
          data: await online.gateway.check(context.req.valid('json')),
        }),
    );
  });

export default agentsCheckModel;
