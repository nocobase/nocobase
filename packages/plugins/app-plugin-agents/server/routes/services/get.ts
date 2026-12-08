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
const { domainRouter, tags, ModelServiceViewSchema } = modelsRoutes;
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
    '/agents/services',
    scoped,
    allow('agents.services', 'read'),
    describeRoute({
      tags,
      summary: 'List model services',
      operationId: 'agentsListModelServices',
      ...cliRoute({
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
}
/** GET /api/agents/services. */
const agentsListModelServices: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).personOrScopedKey,
        modelRoutesOptions(container),
      ) as unknown as Hono,
  );
export default agentsListModelServices;
