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
    '/agents/runs/:runId/retry',
    guard,
    runAccess('manage'),
    describeRoute({
      tags,
      summary: 'Retry a run',
      operationId: 'agentsRetryRun',
      ...cliRoute({
        command: 'run retry',
        args: ['runId'],
        flags: { runId: { name: 'run' } },
      }),
      description:
        'Queues a new run with the same input once. Whoever started or owns it, or a manager of agents, may. Repeating a retry returns RUN_ALREADY_RETRIED (FAILED_PRECONDITION) with the replacement run id.',
      responses: {
        200: dataResponse(RunSchema),
        400: apiErrorResponse(
          400,
          'The run cannot be retried (`RUN_NOT_RETRYABLE`) or has already been retried (`RUN_ALREADY_RETRIED`).',
        ),
        404: noRun,
        ...apiErrorResponses,
      },
    }),
    runParam,
    async (context) =>
      context.json({
        data: runForViewer(
          await services.runs.retry(
            context.req.valid('param').runId,
            caller(context).userId,
            // Display attribution trusts the client header. Other HTTP callers,
            // including API-key scripts, are runRecord; api is for service callers.
            context.req.header('x-nocobase-client') === 'cli'
              ? 'cli'
              : 'runRecord',
          ),
          await machineViewer(context),
        ),
      }),
  );
}
/** POST /api/agents/runs/:runId/retry. */
const agentsRetryRun: AppApiRouteContribution<AppPluginApplication> =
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
export default agentsRetryRun;
