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
const { AgentPatchSchema, domainRouter, tags, AgentSchema, caller } =
  adminRoutes;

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

  return router.patch(
    '/agents/:agentId',
    scoped,
    can('agents.agents', 'manage'),
    describeRoute({
      tags,
      summary: 'Update an agent',
      operationId: 'agentsUpdateAgent',
      ...cliRoute({
        command: 'agent update',
        args: ['agentId'],
        flags: {
          agentId: { name: 'agent' },
          description: { name: 'good-at', contentFile: true },
        },
        examples: [
          'agent update <agent> --good-at "Code review" --enabled --expected-revision 2',
          'agent update <agent> --no-enabled --expected-revision 3',
        ],
      }),
      description:
        "Writes what an agent discovered from runners is good at, its default reasoning effort, and enables or disables it, against the revision the edit was made from. An agent is enabled only with a description. Disabling withdraws its queued runs. An application's own agent is changed through the application. Needs `agents.agents` manage.",
      responses: {
        200: dataResponse(AgentSchema),
        400: apiErrorResponse(
          400,
          'An effort its tool does not take (`EFFORT_UNSUPPORTED`), or an application’s own agent (`AGENT_MANAGED`).',
        ),
        404: noAgent,
        409: apiErrorResponse(
          409,
          'Someone changed the agent since the revision named (`REVISION_CONFLICT`, `metadata.revision`).',
        ),
        ...apiErrorResponses,
      },
    }),
    agentParam,
    apiValidator('json', AgentPatchSchema),
    async (context) =>
      context.json({
        data: await services.agents.update(
          context.req.valid('param').agentId,
          caller(context).userId,
          context.req.valid('json'),
        ),
      }),
  );
}
/** PATCH /api/agents/:agentId. */
const agentsUpdateAgent: AppApiRouteContribution<AppPluginApplication> =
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
export default agentsUpdateAgent;
