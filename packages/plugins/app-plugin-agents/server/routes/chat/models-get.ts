import { z } from 'zod';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  modelsRoutes,
  agentsGuards,
  modelRoutesOptions,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { chatAgentModels, usableChatAgents, tags, ChatModelServiceSchema } =
  modelsRoutes;

/** GET /api/agents/models. */
const agentsChatListModels: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const agents = container.resolve(agentsToken);
    const options = modelRoutesOptions(container);
    const router = new Hono().onError(errorHandler);
    if (agents.models.enabled === false) return router;
    const { online } = modelsRoutes.modelsRequestHelpers(agents, options);

    return router.get(
      '/agents/models',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: 'List the models of the model services',
        operationId: 'agentsChatListModels',
        ...cliRoute(false),
        description:
          'Only chat models of enabled agents the signed-in caller may chat with.',
        responses: {
          200: listResponse(ChatModelServiceSchema),
          ...apiErrorResponses,
        },
      }),
      apiValidator(
        'query',
        z.object({
          kind: z.enum(['chat', 'embedding', 'rerank']).default('chat'),
        }),
      ),
      async (context) => {
        const query = context.req.valid('query');
        if (query.kind !== 'chat')
          return context.json({
            data: [],
            meta: { total: 0 },
          });
        const { services } = await online.gateway.catalog(query.kind);
        // The chat panel's list: only the models people added as Chat Agents and the caller may talk to.
        const usable = usableChatAgents(
          await agents.agents.list(),
          await online.services.list(),
          await context.get('caller').chatAudience(),
        );
        const data = chatAgentModels(services, usable).map((service) =>
          ChatModelServiceSchema.parse(service),
        );
        return context.json({ data, meta: { total: data.length } });
      },
    );
  });

export default agentsChatListModels;
