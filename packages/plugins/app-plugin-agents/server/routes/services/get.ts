import { Hono } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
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
const { tags, ModelServiceViewSchema } = modelsRoutes;

/** GET /api/agents/services. */
const agentsListModelServices: AppApiRouteContribution<AppPluginApplication> =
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
      '/agents/services',
      agentsGuards(container).personOrScopedKey,
      allow('agents.services', 'read'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'List model services',
        operationId: 'agentsListModelServices',
        ...cliRoute({
          action: 'agents.services/read',
          command: 'service list',
          columns: ['name', 'title', 'provider', 'enabled', 'apiKeySet'],
        }),
        description:
          'Needs `agents.services` read. Keys are never answered, only whether one is set.',
        responses: {
          200: listResponse(ModelServiceViewSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) => {
        const data = await online.services.list();
        return context.json({ data, meta: { total: data.length } });
      },
    );
  });

export default agentsListModelServices;
