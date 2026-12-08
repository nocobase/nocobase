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
const { domainRouter, tags, RunBriefSchema, notFoundAs } = adminRoutes;

type AdminEnv = adminRoutes.AdminEnv;
export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
  skillPolicy: () => SkillPolicy | undefined = () => undefined,
  usagePolicy: () => UsagePolicy | undefined = () => undefined,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { runParam, runVisibility, runAccess } =
    adminRoutes.adminRequestHelpers(services, skillPolicy, usagePolicy);

  return router.get(
    '/agents/runs/:runId/brief',
    guard,
    runAccess('read'),
    describeRoute({
      tags,
      summary: "Get a run's brief",
      operationId: 'agentsGetRunBrief',
      ...cliRoute({
        command: 'run brief',
        args: ['runId'],
        flags: { runId: { name: 'run' } },
      }),
      description: `The brief the run's latest attempt was given. ${runVisibility}`,
      responses: {
        200: dataResponse(RunBriefSchema),
        404: notFoundAs('The run or its brief'),
        ...apiErrorResponses,
      },
    }),
    runParam,
    async (context) =>
      context.json({
        data: await services.runs.brief(context.req.valid('param').runId),
      }),
  );
}
/** GET /api/agents/runs/:runId/brief. */
const agentsGetRunBrief: AppApiRouteContribution<AppPluginApplication> =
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
export default agentsGetRunBrief;
