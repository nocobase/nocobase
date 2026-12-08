import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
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
const { agentViews, domainRouter, tags, AgentViewSchema, caller } = adminRoutes;

type AdminEnv = adminRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
  skillPolicy: () => SkillPolicy | undefined = () => undefined,
  usagePolicy: () => UsagePolicy | undefined = () => undefined,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { agentParam, noAgent } = adminRoutes.adminRequestHelpers(
    services,
    skillPolicy,
    usagePolicy,
  );

  return router.get(
    '/agents/:agentId',
    guard,
    describeRoute({
      tags,
      summary: 'Get an agent',
      operationId: 'agentsGetAgent',
      ...cliRoute({
        command: 'agent get',
        args: ['agentId'],
        flags: { agentId: { name: 'agent' } },
      }),
      description:
        'An agent as the Agent page shows it. An application’s own agent, such as a project manager, is answered too.',
      responses: {
        200: dataResponse(AgentViewSchema),
        404: noAgent,
        ...apiErrorResponses,
      },
    }),
    agentParam,
    async (context) => {
      const who = caller(context);
      const agent = await services.agents.get(
        context.req.valid('param').agentId,
      );
      const [data] = await agentViews(services.tx.read(), [agent], {
        availability: services.availability,
        suggestion: services.agents.suggestion,
        userId: who.userId,
        canEdit: await who.can('agents.agents', 'manage'),
        now: services.clock.now(),
        actionsOf: services.agentActions,
        modelServices: services.models.enabled
          ? await services.models.services.list()
          : [],
      });
      return context.json({ data });
    },
  );
}
/** GET /api/agents/:agentId. */
const agentsGetAgent: AppApiRouteContribution<AppPluginApplication> =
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
export default agentsGetAgent;
