import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import type { Hono, MiddlewareHandler } from 'hono';

import {
  modelsRoutes,
  agentsGuards,
  modelRoutesOptions,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
type Agents = modelsRoutes.Agents;
const { domainRouter, tags, ProviderModelsSchema, ConnectionSchema } =
  modelsRoutes;
type AdminEnv = modelsRoutes.AdminEnv;

type ModelRoutesOptions = modelsRoutes.ModelRoutesOptions;
export function createRoute(
  agents: Agents,
  scoped: MiddlewareHandler<AdminEnv>,
  options: ModelRoutesOptions = {},
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();
  if (agents.models.enabled === false) return router;
  const { online, allow, invalidConnection, noService } =
    modelsRoutes.modelsRequestHelpers(agents, options);

  return router.post(
    '/agents/discoverModels',
    scoped,
    allow('agents.services', 'manage'),
    describeRoute({
      tags,
      summary: 'Discover the models a provider lists',
      operationId: 'agentsDiscoverModels',
      ...cliRoute({ command: 'service discover' }),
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
}
/** POST /api/agents/discoverModels. */
const agentsDiscoverModels: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).personOrScopedKey,
        modelRoutesOptions(container),
      ) as unknown as Hono,
  );
export default agentsDiscoverModels;
