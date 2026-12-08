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
const { runForViewer, domainRouter, tags, RunDetailSchema } = adminRoutes;

type AdminEnv = adminRoutes.AdminEnv;
export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
  skillPolicy: () => SkillPolicy | undefined = () => undefined,
  usagePolicy: () => UsagePolicy | undefined = () => undefined,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { runParam, noRun, runVisibility, machineViewer, runAccess } =
    adminRoutes.adminRequestHelpers(services, skillPolicy, usagePolicy);

  return router.get(
    '/agents/runs/:runId',
    guard,
    runAccess('read'),
    describeRoute({
      tags,
      summary: 'Get a run',
      operationId: 'agentsGetRun',
      ...cliRoute({
        command: 'run get',
        args: ['runId'],
        flags: { runId: { name: 'run' } },
      }),
      description: `With its inputs, repositories and usage. ${runVisibility}`,
      responses: {
        200: dataResponse(RunDetailSchema),
        404: noRun,
        ...apiErrorResponses,
      },
    }),
    runParam,
    async (context) =>
      context.json({
        data: runForViewer(
          await services.runs.detail(context.req.valid('param').runId),
          await machineViewer(context),
        ),
      }),
  );
}
/** GET /api/agents/runs/:runId. */
const agentsGetRun: AppApiRouteContribution<AppPluginApplication> =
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
export default agentsGetRun;
