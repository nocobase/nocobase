import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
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
const {
  visibilityFilter,
  domainRouter,
  tags,
  AgentNameSchema,
  RunAgentsQuery,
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

  const { runVisibility } = adminRoutes.adminRequestHelpers(
    services,
    skillPolicy,
    usagePolicy,
  );

  return router.get(
    '/agents/runAgents',
    guard,
    describeRoute({
      tags,
      summary: "List the agents of a subject's runs",
      operationId: 'agentsListRunAgents',
      // UI-only: the options of a run history's agent filter.
      ...cliRoute(false),
      description: `Every agent with at least one run on the subject, removed ones included, by id and name, each once. Counts the runs \`GET /api/agents/runs\` shows the caller: ${runVisibility}`,
      responses: {
        200: listResponse(AgentNameSchema),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', RunAgentsQuery),
    async (context) => {
      const who = caller(context);
      const query = context.req.valid('query');
      // The same runs `GET /runs` shows: a private subject's only to the people involved.
      const all =
        services.subjects.get(query.subjectKind)?.private !== true &&
        (await who.can('agents.agents', 'read'));
      const ids = await services.runs.agentIds({
        subjectKind: query.subjectKind,
        subjectId: query.subjectId,
        visibility: await visibilityFilter(
          services.tx.read(),
          services.subjects,
          who.userId,
          all,
        ),
      });
      const data = await services.agents.directory(services.tx.read(), ids);
      return context.json({ data, meta: { total: data.length } });
    },
  );
}
/** GET /api/agents/runAgents. */
const agentsListRunAgents: AppApiRouteContribution<AppPluginApplication> =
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
export default agentsListRunAgents;
