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
const { tags, ModelCheckSchema, ConnectionCheckSchema } = modelsRoutes;

/** POST /api/agents/checkConnection. */
const agentsCheckConnection: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const agents = container.resolve(agentsToken);
    const options = modelRoutesOptions(container);
    const router = new Hono().onError(errorHandler);
    if (agents.models.enabled === false) return router;
    const { online, allow, invalidConnection, noService } =
      modelsRoutes.modelsRequestHelpers(agents, options);

    return router.post(
      '/agents/checkConnection',
      agentsGuards(container).personOrScopedKey,
      allow('agents.services', 'manage'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Check a model over a connection',
        operationId: 'agentsCheckConnection',
        ...cliRoute({
          action: 'agents.services/manage',
          command: 'service check',
        }),
        description:
          "Asks a model for a short answer (an embedding, a ranking) over a connection being edited, or a saved service's. Needs `agents.services` manage. A model that does not answer is `ok: false` with the reason, not an error.",
        responses: {
          200: dataResponse(ModelCheckSchema),
          400: invalidConnection,
          404: noService,
          ...apiErrorResponses,
        },
      }),
      apiValidator('json', ConnectionCheckSchema),
      async (context) =>
        context.json({
          data: await online.services.check(context.req.valid('json')),
        }),
    );
  });

export default agentsCheckConnection;
