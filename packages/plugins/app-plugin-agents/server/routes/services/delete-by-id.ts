import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  describeRoute,
  emptyResponse,
} from '@nocobase/app-server/router';

import {
  personOrRunSecurity,
  errorHandler,
  modelsRoutes,
  agentsGuards,
  modelRoutesOptions,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags } = modelsRoutes;

/** DELETE /api/agents/services/:serviceName. */
const agentsDeleteModelService: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const agents = container.resolve(agentsToken);
    const options = modelRoutesOptions(container);
    const router = new Hono().onError(errorHandler);
    if (agents.models.enabled === false) return router;
    const { online, allow, serviceParam, noService } =
      modelsRoutes.modelsRequestHelpers(agents, options);

    return router.delete(
      '/agents/services/:serviceName',
      agentsGuards(container).personOrScopedKey,
      allow('agents.services', 'manage'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Delete a model service',
        operationId: 'agentsDeleteModelService',
        ...cliRoute({
          action: 'agents.services/manage',
          command: 'service delete',
          args: ['serviceName'],
          flags: { serviceName: { name: 'service' } },
          confirm: 'Delete this model service? Agents using it stop answering.',
        }),
        description: 'Needs `agents.services` manage.',
        responses: {
          204: emptyResponse(),
          404: noService,
          ...apiErrorResponses,
        },
      }),
      serviceParam,
      async (context) => {
        await online.services.remove(context.req.valid('param').serviceName);
        return context.body(null, 204);
      },
    );
  });

export default agentsDeleteModelService;
