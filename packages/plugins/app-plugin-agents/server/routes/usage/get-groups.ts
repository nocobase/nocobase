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

import { z } from 'zod';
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
const { domainRouter, tags, UsageRangeQuery, caller } = adminRoutes;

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
    '/agents/usage/groups',
    scoped,
    describeRoute({
      tags,
      summary: 'List visible groups with run usage',
      operationId: 'agentsListUsageGroups',
      ...cliRoute(false),
      description:
        'The filter options for the usage report. Lists the caller’s visible groups with run usage in the selected UTC date range, using the same run permissions as the report.',
      responses: {
        200: dataResponse(
          z.array(z.object({ id: z.string(), name: z.string() })),
        ),
        400: apiErrorResponse(
          400,
          'The UTC date range is invalid (INVALID_ARGUMENT).',
        ),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', UsageRangeQuery),
    async (context) => {
      const who = caller(context);
      return context.json({
        data: await services.reporting.usageGroups(
          { userId: who.userId, allRuns: await usageOfAll(who) },
          context.req.valid('query'),
        ),
      });
    },
  );
}
/** GET /api/agents/usage/groups. */
const agentsListUsageGroups: AppApiRouteContribution<AppPluginApplication> =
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
export default agentsListUsageGroups;
