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
const { domainRouter, tags, ModelServiceSavedSchema, UpdateServiceSchema } =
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
  const {
    online,
    allow,
    serviceParam,
    addChatAgents,
    invalidConnection,
    noService,
  } = modelsRoutes.modelsRequestHelpers(agents, options);

  return router.patch(
    '/agents/services/:serviceName',
    scoped,
    allow('agents.services', 'manage'),
    describeRoute({
      tags,
      summary: 'Update a model service',
      operationId: 'agentsUpdateModelService',
      ...cliRoute({
        command: 'service update',
        args: ['serviceName'],
        bodyFile: 'file',
        flags: { serviceName: { name: 'service' } },
      }),
      description:
        'Needs `agents.services` manage. An omitted key keeps the stored one; `null` removes it. With `addChatAgents`, a Chat Agent is added for each chat model the update makes it offer (`chatAgents`).',
      responses: {
        200: dataResponse(ModelServiceSavedSchema),
        400: invalidConnection,
        404: noService,
        ...apiErrorResponses,
      },
    }),
    serviceParam,
    apiValidator('json', UpdateServiceSchema),
    async (context) => {
      const name = context.req.valid('param').serviceName;
      const { addChatAgents: withAgents, ...input } = context.req.valid('json');
      if (!withAgents)
        return context.json({
          data: await online.services.update(name, input),
        });
      // The models this update added, against the row it locked: not one another update added meanwhile.
      const { service, added } = await online.services.updateAdding(
        name,
        input,
      );
      return context.json({
        data: await addChatAgents(context.get('caller'), added, service),
      });
    },
  );
}
/** PATCH /api/agents/services/:serviceName. */
const agentsUpdateModelService: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).personOrScopedKey,
        modelRoutesOptions(container),
      ) as unknown as Hono,
  );
export default agentsUpdateModelService;
