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
const { domainRouter, tags, ModelUsageReportSchema, UsageRangeQuery, caller } =
  adminRoutes;

type AdminEnv = adminRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  scoped: MiddlewareHandler<AdminEnv>,
  skillPolicy: () => SkillPolicy | undefined = () => undefined,
  usagePolicy: () => UsagePolicy | undefined = () => undefined,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { usageOfAll } = adminRoutes.adminRequestHelpers(
    services,
    skillPolicy,
    usagePolicy,
  );

  return router.get(
    '/agents/usage/models',
    scoped,
    describeRoute({
      tags,
      summary: 'Get the model usage outside runs',
      operationId: 'agentsGetModelUsage',
      ...cliRoute({ command: 'model usage' }),
      description:
        "Model use outside runs, including Chat Agent turns, over `from` to `to`. Rows only for a reader of usage (`agents.prices` read, or whom the application's usage policy admits).",
      responses: {
        200: dataResponse(ModelUsageReportSchema),
        400: apiErrorResponse(
          400,
          '`from` or `to` is not a date, they are out of order, or they span more than 366 days (`INVALID_ARGUMENT`).',
        ),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', UsageRangeQuery),
    async (context) => {
      const who = caller(context);
      const range = Object.fromEntries(
        Object.entries(context.req.valid('query')).filter(([, value]) => value),
      );
      return context.json({
        data: await services.reporting.modelUsage(
          {
            userId: who.userId,
            allRuns: await usageOfAll(who),
          },
          range,
        ),
      });
    },
  );
}
/** GET /api/agents/usage/models. */
const agentsGetModelUsage: AppApiRouteContribution<AppPluginApplication> =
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
export default agentsGetModelUsage;
