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
const { tags, ProviderModelsSchema, ConnectionSchema } = modelsRoutes;

/** POST /api/agents/discoverModels. */
const agentsDiscoverModels: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const agents = container.resolve(agentsToken);
    const options = modelRoutesOptions(container);
    const router = new Hono().onError(errorHandler);
    if (agents.models.enabled === false) return router;
    const { online, allow, invalidConnection, noService } =
      modelsRoutes.modelsRequestHelpers(agents, options);

    return router.post(
      '/agents/discoverModels',
      agentsGuards(container).personOrScopedKey,
      allow('agents.services', 'manage'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Discover the models a provider lists',
        operationId: 'agentsDiscoverModels',
        ...cliRoute({
          action: 'agents.services/manage',
          command: 'service discover',
        }),
        description:
          "Asks the provider for its models over a connection being edited, or a saved service's (`service`), whose stored key is used when none is given. Needs `agents.services` manage. A provider that cannot be reached is `ok: false` with the reason, not an error.",
        responses: {
          200: dataResponse(ProviderModelsSchema),
          400: invalidConnection,
          404: noService,
          ...apiErrorResponses,
        },
      }),
      apiValidator('json', ConnectionSchema),
      async (context) =>
        context.json({
          data: await online.services.models(context.req.valid('json')),
        }),
    );
  });

export default agentsDiscoverModels;
