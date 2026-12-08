import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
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
const { runForViewer, domainRouter, tags, RunSchema, caller } = adminRoutes;

type AdminEnv = adminRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
  skillPolicy: () => SkillPolicy | undefined = () => undefined,
  usagePolicy: () => UsagePolicy | undefined = () => undefined,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { runParam, noRun, machineViewer, runAccess } =
    adminRoutes.adminRequestHelpers(services, skillPolicy, usagePolicy);

  return router.post(
    '/agents/runs/:runId/cancel',
    guard,
    runAccess('manage'),
    describeRoute({
      tags,
      summary: 'Cancel a run',
      operationId: 'agentsCancelRun',
      ...cliRoute({
        command: 'run cancel',
        args: ['runId'],
        flags: { runId: { name: 'run' } },
        confirm: 'Cancel this run?',
      }),
      description:
        'A queued run is cancelled at once; a held one is asked to stop. Whoever started or owns it, or a manager of agents, may.',
      responses: {
        200: dataResponse(RunSchema),
        400: apiErrorResponse(400, 'The run has ended (`RUN_NOT_ACTIVE`).'),
        404: noRun,
        ...apiErrorResponses,
      },
    }),
    runParam,
    async (context) =>
      context.json({
        data: runForViewer(
          await services.runs.cancel(
            context.req.valid('param').runId,
            caller(context).userId,
            undefined,
            // A run's own token stops work as that agent, not as the person it acts for.
            caller(context).run
              ? { byRunId: caller(context).run!.id }
              : undefined,
          ),
          await machineViewer(context),
        ),
      }),
  );
}
/** POST /api/agents/runs/:runId/cancel. */
const agentsCancelRun: AppApiRouteContribution<AppPluginApplication> =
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
export default agentsCancelRun;
