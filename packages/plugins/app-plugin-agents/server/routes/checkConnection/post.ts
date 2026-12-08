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
const { domainRouter, tags, ModelCheckSchema, ConnectionCheckSchema } =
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
    '/agents/checkConnection',
    scoped,
    allow('agents.services', 'manage'),
    describeRoute({
      tags,
      summary: 'Check a model over a connection',
      operationId: 'agentsCheckConnection',
      ...cliRoute({ command: 'service check' }),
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
}
/** POST /api/agents/checkConnection. */
const agentsCheckConnection: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).personOrScopedKey,
        modelRoutesOptions(container),
      ) as unknown as Hono,
  );
export default agentsCheckConnection;
