import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  personOrRunSecurity,
  modelsRoutes,
  agentsGuards,
  modelRoutesOptions,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, ModelCatalogQuery, ModelCatalogServiceSchema } = modelsRoutes;

/** GET /api/settings/agents/models. */
const agentsListModels: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const agents = container.resolve(agentsToken);
    const options = modelRoutesOptions(container);
    const router = new Hono().onError(errorHandler);
    if (agents.models.enabled === false) return router;
    const { online } = modelsRoutes.modelsRequestHelpers(agents, options);

    return router.get(
      '/settings/agents/models',
      agentsGuards(container).settings('agents.agents', 'read'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'List the models of the model services',
        operationId: 'agentsListModels',
        ...cliRoute({
          action: 'agents.agents/read',
          command: 'model list',
          columns: ['name', 'title', 'provider', 'models'],
        }),
        description:
          'The enabled model services and their models of one kind (`chat` by default), for a reader of agents. Never returns credentials.',
        responses: {
          200: listResponse(ModelCatalogServiceSchema),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', ModelCatalogQuery.omit({ chatAgents: true })),
      async (context) => {
        const query = context.req.valid('query');
        const { services } = await online.gateway.catalog(query.kind);

        return context.json({
          data: services,
          meta: { total: services.length },
        });
      },
    );
  });

export default agentsListModels;
