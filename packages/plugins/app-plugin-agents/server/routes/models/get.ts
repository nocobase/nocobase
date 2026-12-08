import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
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
const {
  chatAgentModels,
  usableChatAgents,
  domainRouter,
  tags,
  ModelCatalogQuery,
  ModelCatalogServiceSchema,
} = modelsRoutes;

type AdminEnv = modelsRoutes.AdminEnv;

type ModelRoutesOptions = modelsRoutes.ModelRoutesOptions;
export function createRoute(
  agents: Agents,
  guard: MiddlewareHandler<AdminEnv>,
  options: ModelRoutesOptions = {},
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();
  if (agents.models.enabled === false) return router;
  const { online } = modelsRoutes.modelsRequestHelpers(agents, options);

  return router.get(
    '/agents/models',
    guard,
    describeRoute({
      tags,
      summary: 'List the models of the model services',
      operationId: 'agentsListModels',
      ...cliRoute({
        command: 'model list',
        columns: ['name', 'title', 'provider', 'models'],
      }),
      description:
        'The enabled model services and their models of one kind (`chat` by default), for whoever picks a model; names only, never keys. With `chatAgents`, only the chat models that are enabled Chat Agents the caller may chat with, each labelled with its agent’s name: the chat panel’s list.',
      responses: {
        200: listResponse(ModelCatalogServiceSchema),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', ModelCatalogQuery),
    async (context) => {
      const query = context.req.valid('query');
      const { services } = await online.gateway.catalog(query.kind);
      if (!query.chatAgents || query.kind !== 'chat')
        return context.json({
          data: services,
          meta: { total: services.length },
        });
      // The chat panel's list: only the models people added as Chat Agents and the caller may talk to.
      const usable = usableChatAgents(
        await agents.agents.list(),
        await online.services.list(),
        await context.get('caller').chatAudience(),
      );
      const data = chatAgentModels(services, usable);
      return context.json({ data, meta: { total: data.length } });
    },
  );
}
/** GET /api/agents/models. */
const agentsListModels: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
        modelRoutesOptions(container),
      ) as unknown as Hono,
  );
export default agentsListModels;
