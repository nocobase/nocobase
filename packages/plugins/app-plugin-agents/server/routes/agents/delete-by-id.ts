import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
  apiErrorResponses,
  cliRoute,
  describeRoute,
  emptyResponse,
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
const { domainRouter, tags, caller } = adminRoutes;

type AdminEnv = adminRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  scoped: MiddlewareHandler<AdminEnv>,
  skillPolicy: () => SkillPolicy | undefined = () => undefined,
  usagePolicy: () => UsagePolicy | undefined = () => undefined,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { can, agentParam, noAgent } = adminRoutes.adminRequestHelpers(
    services,
    skillPolicy,
    usagePolicy,
  );

  return router.delete(
    '/agents/:agentId',
    scoped,
    can('agents.agents', 'manage'),
    describeRoute({
      tags,
      summary: 'Remove a Chat Agent',
      operationId: 'agentsDeleteAgent',
      ...cliRoute({
        command: 'agent remove',
        args: ['agentId'],
        flags: { agentId: { name: 'agent' } },
      }),
      description:
        'Removes a Chat Agent: people can no longer pick it, and its conversations stay readable. A Coding Agent is disabled instead (`AGENT_MANAGED`). Needs `agents.agents` manage.',
      responses: {
        204: emptyResponse('Removed.'),
        400: apiErrorResponse(
          400,
          'Not a Chat Agent (`AGENT_MANAGED`), or it is the team default (`AGENT_TEAM_DEFAULT`).',
        ),
        404: noAgent,
        ...apiErrorResponses,
      },
    }),
    agentParam,
    async (context) => {
      await services.agents.remove(
        context.req.valid('param').agentId,
        caller(context).userId,
      );
      return context.body(null, 204);
    },
  );
}
/** DELETE /api/agents/:agentId. */
const agentsDeleteAgent: AppApiRouteContribution<AppPluginApplication> =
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
export default agentsDeleteAgent;
