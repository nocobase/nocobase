import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import type { Hono, MiddlewareHandler } from 'hono';

import {
  modelsRoutes,
  agentsGuards,
  modelRoutesOptions,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
type Agents = modelsRoutes.Agents;
const { domainRouter, tags, ModelProviderSchema } = modelsRoutes;
type AdminEnv = modelsRoutes.AdminEnv;

type ModelRoutesOptions = modelsRoutes.ModelRoutesOptions;
export function createRoute(
  agents: Agents,
  scoped: MiddlewareHandler<AdminEnv>,
  options: ModelRoutesOptions = {},
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();
  if (agents.models.enabled === false) return router;
  const { online, allow } = modelsRoutes.modelsRequestHelpers(agents, options);

  return router.get(
    '/agents/modelProviders',
    scoped,
    allow('agents.services', 'read'),
    describeRoute({
      tags,
      summary: 'List model service providers',
      operationId: 'agentsListModelProviders',
      ...cliRoute({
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
}
/** GET /api/agents/modelProviders. */
const agentsListModelProviders: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).personOrScopedKey,
        modelRoutesOptions(container),
      ) as unknown as Hono,
  );
export default agentsListModelProviders;
