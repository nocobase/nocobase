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
const { domainRouter, tags, ModelServiceSavedSchema, CreateServiceSchema } =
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
  const { online, allow, addChatAgents, invalidConnection } =
    modelsRoutes.modelsRequestHelpers(agents, options);

  return router.post(
    '/agents/services',
    scoped,
    allow('agents.services', 'manage'),
    describeRoute({
      tags,
      summary: 'Create a model service',
      operationId: 'agentsCreateModelService',
      ...cliRoute({
        command: 'service create',
        bodyFile: 'file',
        flags: { apiKey: { prompt: true } },
        examples: ['service create --title OpenAI --provider openai'],
      }),
      description:
        'Needs `agents.services` manage. The key is stored encrypted and never answered. With `addChatAgents`, a Chat Agent is added for each of its chat models (`chatAgents`).',
      responses: {
        201: dataResponse(ModelServiceSavedSchema, 'Created.'),
        400: invalidConnection,
        ...apiErrorResponses,
      },
    }),
    apiValidator('json', CreateServiceSchema),
    async (context) => {
      const { addChatAgents: withAgents, ...input } = context.req.valid('json');
      const saved = await online.services.create(input);
      return context.json(
        {
          data: withAgents
            ? await addChatAgents(context.get('caller'), saved.models, saved)
            : saved,
        },
        201,
      );
    },
  );
}
/** POST /api/agents/services. */
const agentsCreateModelService: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).personOrScopedKey,
        modelRoutesOptions(container),
      ) as unknown as Hono,
  );
export default agentsCreateModelService;
