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
const { domainRouter, tags, ModelCheckSchema, ModelRefSchema } = modelsRoutes;
type AdminEnv = modelsRoutes.AdminEnv;

type ModelRoutesOptions = modelsRoutes.ModelRoutesOptions;
export function createRoute(
  agents: Agents,
  guard: MiddlewareHandler<AdminEnv>,
  options: ModelRoutesOptions = {},
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();
  if (agents.models.enabled === false) return router;
  const { online, allow } = modelsRoutes.modelsRequestHelpers(agents, options);

  return router.post(
    '/agents/checkModel',
    guard,
    allow('agents.agents', 'read'),
    describeRoute({
      tags,
      summary: 'Check that a model answers',
      operationId: 'agentsCheckModel',
      ...cliRoute({
        command: 'model check',
        flags: { modelService: { name: 'service' } },
        examples: ['model check --service openai --model gpt-5'],
      }),
      description:
        'Asks a model of a saved model service for a short answer. Needs `agents.agents` read. A model that does not answer is `ok: false` with the reason, not an error.',
      responses: { 200: dataResponse(ModelCheckSchema), ...apiErrorResponses },
    }),
    apiValidator('json', ModelRefSchema),
    async (context) =>
      context.json({
        data: await online.gateway.check(context.req.valid('json')),
      }),
  );
}
/** POST /api/agents/checkModel. */
const agentsCheckModel: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
        modelRoutesOptions(container),
      ) as unknown as Hono,
  );
export default agentsCheckModel;
