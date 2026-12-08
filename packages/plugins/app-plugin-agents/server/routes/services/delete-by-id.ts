import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  describeRoute,
  emptyResponse,
} from '@nocobase/app-server/router';
import type { Hono, MiddlewareHandler } from 'hono';

import {
  modelsRoutes,
  agentsGuards,
  modelRoutesOptions,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
type Agents = modelsRoutes.Agents;
const { domainRouter, tags } = modelsRoutes;
type AdminEnv = modelsRoutes.AdminEnv;

type ModelRoutesOptions = modelsRoutes.ModelRoutesOptions;
export function createRoute(
  agents: Agents,
  scoped: MiddlewareHandler<AdminEnv>,
  options: ModelRoutesOptions = {},
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();
  if (agents.models.enabled === false) return router;
  const { online, allow, serviceParam, noService } =
    modelsRoutes.modelsRequestHelpers(agents, options);

  return router.delete(
    '/agents/services/:serviceName',
    scoped,
    allow('agents.services', 'manage'),
    describeRoute({
      tags,
      summary: 'Delete a model service',
      operationId: 'agentsDeleteModelService',
      ...cliRoute({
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
}
/** DELETE /api/agents/services/:serviceName. */
const agentsDeleteModelService: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).personOrScopedKey,
        modelRoutesOptions(container),
      ) as unknown as Hono,
  );
export default agentsDeleteModelService;
