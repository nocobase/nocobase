import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import type { Hono, MiddlewareHandler } from 'hono';

import {
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import {
  agentsToken,
  skillPolicyToken,
  usagePolicyToken,
} from '@nocobase/app-plugin-agents/server/tokens';
type Agents = adminRoutes.Agents;
type SkillPolicy = adminRoutes.SkillPolicy;
type UsagePolicy = adminRoutes.UsagePolicy;
const { ChatAgentCreateSchema, domainRouter, tags, AgentSchema, caller } =
  adminRoutes;

type AdminEnv = adminRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  scoped: MiddlewareHandler<AdminEnv>,
  skillPolicy: () => SkillPolicy | undefined = () => undefined,
  usagePolicy: () => UsagePolicy | undefined = () => undefined,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { can } = adminRoutes.adminRequestHelpers(
    services,
    skillPolicy,
    usagePolicy,
  );

  return router.post(
    '/agents/chatAgents',
    scoped,
    can('agents.agents', 'manage'),
    describeRoute({
      tags,
      summary: "Add Chat Agents from a model service's chat models",
      operationId: 'agentsCreateChatAgents',
      ...cliRoute({
        command: 'agent create-chat',
        bodyFile: 'input',
        examples: ['agent create-chat --input agents.json'],
      }),
      description:
        "Adds a Chat Agent for each listed chat model of a model service: it answers through the service's API, in the application. A model that already has one returns `AGENT_EXISTS`. Needs `agents.agents` manage.",
      responses: {
        201: listResponse(AgentSchema),
        400: apiErrorResponse(
          400,
          'The service does not exist or is off (`SERVICE_UNAVAILABLE`), a model is not one of its chat models (`MODEL_UNAVAILABLE`), is listed twice (`MODEL_DUPLICATE`) or already has a Chat Agent (`AGENT_EXISTS`).',
        ),
        ...apiErrorResponses,
      },
    }),
    apiValidator('json', ChatAgentCreateSchema),
    async (context) => {
      const data = await services.agents.createChatAgents(
        context.req.valid('json'),
        caller(context).userId,
      );
      context.status(201);
      return context.json({ data, meta: { total: data.length } });
    },
  );
}
/** POST /api/agents/chatAgents. */
const agentsCreateChatAgents: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).personOrScopedKey,
        () =>
          container.has(skillPolicyToken)
            ? container.resolve(skillPolicyToken)
            : undefined,
        () =>
          container.has(usagePolicyToken)
            ? container.resolve(usagePolicyToken)
            : undefined,
      ) as unknown as Hono,
  );
export default agentsCreateChatAgents;
