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
const {
  CONVERSATION_SUBJECT,
  invalid,
  domainRouter,
  tags,
  BriefPreviewSchema,
  PreviewBriefQuery,
  notFoundAs,
  caller,
} = adminRoutes;
type Agents = adminRoutes.Agents;
type SkillPolicy = adminRoutes.SkillPolicy;
type UsagePolicy = adminRoutes.UsagePolicy;

type AdminEnv = adminRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
  skillPolicy: () => SkillPolicy | undefined = () => undefined,
  usagePolicy: () => UsagePolicy | undefined = () => undefined,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { can, agentParam } = adminRoutes.adminRequestHelpers(
    services,
    skillPolicy,
    usagePolicy,
  );
  const nameOf = async (userId: string): Promise<string> =>
    (await services.people.names(services.tx.read(), [userId])).get(userId) ??
    userId;
  return router.get(
    '/agents/:agentId/previewBrief',
    guard,
    can('agents.agents', 'read'),
    describeRoute({
      tags,
      summary: "Preview an agent's full prompt",
      operationId: 'agentsPreviewAgentBrief',
      ...cliRoute({
        command: 'agent brief',
        args: ['agentId'],
        flags: { agentId: { name: 'agent' } },
        examples: [
          'agent brief <agent>',
          'agent brief <agent> --scenario conversation',
        ],
      }),
      description:
        "What a run of the agent would be sent now in a scenario, rendered on a made-up subject whose values are marked `[sample]`: the system prompt in one (the rules, the task, the context and, last, the agent's own prompt) and the first message. `scenario` is a subject kind that offers a sample (for example, `issue` or `conversation`), the application's first by default. Needs `agents.agents` read.",
      responses: {
        200: dataResponse(BriefPreviewSchema),
        400: apiErrorResponse(
          400,
          'The scenario offers no sample, or no scenario is given and none offers one (`INVALID_ARGUMENT`).',
        ),
        404: notFoundAs('The agent'),
        ...apiErrorResponses,
      },
    }),
    agentParam,
    apiValidator('query', PreviewBriefQuery),
    async (context) => {
      const who = caller(context);
      const query = context.req.valid('query');
      // The application's own kinds first: a conversation is previewed only when asked for.
      const offered = services.subjects
        .list()
        .filter((binding) => binding.preview);
      const scenario =
        query.scenario ??
        offered.find((binding) => binding.kind !== CONVERSATION_SUBJECT)
          ?.kind ??
        offered[0]?.kind;
      if (!scenario)
        throw invalid('scenario is required: no subject offers a preview.', {
          field: 'scenario',
        });
      return context.json({
        data: await services.briefs.preview(
          context.req.valid('param').agentId,
          scenario,
          { id: who.userId, name: await nameOf(who.userId) },
        ),
      });
    },
  );
}
/** GET /api/agents/:agentId/previewBrief. */
const agentsPreviewAgentBrief: AppApiRouteContribution<AppPluginApplication> =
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
export default agentsPreviewAgentBrief;
