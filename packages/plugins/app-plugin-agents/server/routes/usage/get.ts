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
const { domainRouter, tags, UsageReportSchema, UsageQuerySchema, caller } =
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
    '/agents/usage',
    scoped,
    describeRoute({
      tags,
      summary: 'Get the usage report',
      operationId: 'agentsGetUsage',
      ...cliRoute({
        command: 'run usage',
        flags: {
          groupId: { name: 'group' },
          agentId: { name: 'agent' },
          userId: { name: 'user' },
        },
        examples: ['run usage --group-by agent --from 2026-09-01'],
      }),
      description:
        "What runs used and cost, grouped by `groupBy`, over `from` to `to` (UTC days, the last 30 by default, at most 366; with `subjectKind` and `subjectId`, that subject's runs, every day of them up to `to` unless `from` is given). Runs the caller counts on subjects they may no longer see add up to an unnamed row (`key` `''`) by subject or group, and a report of such a subject is empty. Every run for a reader of usage (`agents.prices` read, or whom the application's usage policy admits), otherwise the runs the caller started or owns.",
      responses: {
        200: dataResponse(UsageReportSchema),
        400: apiErrorResponse(
          400,
          '`from` or `to` is not a date, they are out of order, or they span more than 366 days (`INVALID_ARGUMENT`).',
        ),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', UsageQuerySchema),
    async (context) => {
      const who = caller(context);
      const { groupBy, ...filters } = context.req.valid('query');
      return context.json({
        data: await services.reporting.usage(
          {
            userId: who.userId,
            allRuns: await usageOfAll(who),
          },
          {
            ...Object.fromEntries(
              Object.entries(filters).filter(([, value]) => value),
            ),
            groupBy,
          },
        ),
      });
    },
  );
}
/** GET /api/agents/usage. */
const agentsGetUsage: AppApiRouteContribution<AppPluginApplication> =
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
export default agentsGetUsage;
