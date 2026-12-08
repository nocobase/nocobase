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
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import {
  agentsToken,
  skillPolicyToken,
  usagePolicyToken,
} from '@nocobase/app-plugin-agents/server/tokens';
type AgentReach = adminRoutes.AgentReach;
type Agents = adminRoutes.Agents;
type SkillPolicy = adminRoutes.SkillPolicy;
type UsagePolicy = adminRoutes.UsagePolicy;
const { domainRouter, tags, AgentReachQuery, AgentReachSchema } = adminRoutes;

type AdminEnv = adminRoutes.AdminEnv;
export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
  skillPolicy: () => SkillPolicy | undefined = () => undefined,
  usagePolicy: () => UsagePolicy | undefined = () => undefined,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { can, agentParam, noAgent } = adminRoutes.adminRequestHelpers(
    services,
    skillPolicy,
    usagePolicy,
  );

  return router.get(
    '/agents/:agentId/reach',
    guard,
    can('agents.agents', 'read'),
    describeRoute({
      tags,
      summary: 'Preview what an agent would do for a person',
      operationId: 'agentsGetAgentReach',
      ...cliRoute({
        command: 'agent reach',
        args: ['agentId'],
        flags: { agentId: { name: 'agent' }, userId: { name: 'user' } },
      }),
      description:
        'The business actions the agent would hold were the person to wake it: of those the agent has, the ones the person holds. Needs `agents.agents` read.',
      responses: {
        200: dataResponse(AgentReachSchema),
        404: noAgent,
        ...apiErrorResponses,
      },
    }),
    agentParam,
    apiValidator('query', AgentReachQuery),
    async (context) => {
      const agent = await services.agents.get(
        context.req.valid('param').agentId,
      );
      const { userId } = context.req.valid('query');
      const held = await services.gate.allowed({
        kind: 'run',
        userId,
        displayName: agent.name,
        agent,
      });
      const offered = new Set(services.actions.keys());
      const data: AgentReach = {
        userId,
        actions: [...held].filter((key) => offered.has(key)),
      };
      return context.json({ data });
    },
  );
}
/** GET /api/agents/:agentId/reach. */
const agentsGetAgentReach: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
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
export default agentsGetAgentReach;
