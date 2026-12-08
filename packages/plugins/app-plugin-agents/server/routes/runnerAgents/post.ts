import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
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
const {
  domainRouter,
  tags,
  AgentSchema,
  RunnerAgentCreateInputSchema,
  caller,
} = adminRoutes;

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
    '/agents/runnerAgents',
    scoped,
    can('agents.agents', 'manage'),
    describeRoute({
      tags,
      summary: 'Create an agent from an available model',
      operationId: 'agentsCreateRunnerAgent',
      ...cliRoute({
        command: 'agent create',
        bodyFile: 'input',
        flags: { description: { name: 'good-at', contentFile: true } },
        examples: [
          'agent create --tool gemini --model gemini-2.5-pro --good-at "..."',
        ],
      }),
      description:
        'Creates and enables an agent for an available model. An existing agent for the same tool and model returns `AGENT_EXISTS` and can be enabled from the agent list. Needs `agents.agents` manage.',
      responses: {
        201: dataResponse(AgentSchema),
        400: apiErrorResponse(
          400,
          'An agent for this tool and model already exists (`AGENT_EXISTS`), or the effort is not one its tool takes (`EFFORT_UNSUPPORTED`).',
        ),
        ...apiErrorResponses,
      },
    }),
    apiValidator('json', RunnerAgentCreateInputSchema),
    async (context) => {
      const data = await services.agents.createFromAvailable(
        context.req.valid('json'),
        caller(context).userId,
      );
      context.status(201);
      return context.json({ data });
    },
  );
}
/** POST /api/agents/runnerAgents. */
const agentsCreateRunnerAgent: AppApiRouteContribution<AppPluginApplication> =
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
export default agentsCreateRunnerAgent;
