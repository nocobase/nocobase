import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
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
const { tags, ModelProviderSchema } = modelsRoutes;

/** GET /api/agents/modelProviders. */
const agentsListModelProviders: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const agents = container.resolve(agentsToken);
    const options = modelRoutesOptions(container);
    const router = new Hono().onError(errorHandler);
    if (agents.models.enabled === false) return router;
    const { online, allow } = modelsRoutes.modelsRequestHelpers(
      agents,
      options,
    );

    return router.get(
      '/agents/modelProviders',
      agentsGuards(container).personOrScopedKey,
      allow('agents.services', 'read'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'List model service providers',
        operationId: 'agentsListModelProviders',
        ...cliRoute({
          action: 'agents.services/read',
          command: 'service providers',
          columns: ['name', 'title', 'kinds', 'keyRequired'],
        }),
        description:
          'Needs `agents.services` read. The providers a model service can use: the built-in ones first, then those other plugins registered on the server (`agents.models.providers.register`).',
        responses: {
          200: listResponse(ModelProviderSchema),
          ...apiErrorResponses,
        },
      }),
      (context) => {
        const data = online.providers.list();
        return context.json({ data, meta: { total: data.length } });
      },
    );
  });

export default agentsListModelProviders;
