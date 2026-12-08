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
const { domainRouter, tags, SkillViewSchema } = adminRoutes;

type AdminEnv = adminRoutes.AdminEnv;
export function createRoute(
  services: Agents,
  scoped: MiddlewareHandler<AdminEnv>,
  skillPolicy: () => SkillPolicy | undefined = () => undefined,
  usagePolicy: () => UsagePolicy | undefined = () => undefined,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { can, viewOf, skillParam, noSkill } = adminRoutes.adminRequestHelpers(
    services,
    skillPolicy,
    usagePolicy,
  );

  return router.get(
    '/agents/skills/:skillId',
    scoped,
    can('agents.skills', 'read'),
    describeRoute({
      tags,
      summary: 'Get a skill',
      operationId: 'agentsGetSkill',
      ...cliRoute({
        command: 'skill get',
        args: ['skillId'],
        flags: { skillId: { name: 'skill' } },
      }),
      description:
        'Its body, files and where it is attached, with whether the caller may edit it. Needs `agents.skills` read.',
      responses: {
        200: dataResponse(SkillViewSchema),
        404: noSkill,
        ...apiErrorResponses,
      },
    }),
    skillParam,
    async (context) =>
      context.json({
        data: await viewOf(context, context.req.valid('param').skillId),
      }),
  );
}
/** GET /api/agents/skills/:skillId. */
const agentsGetSkill: AppApiRouteContribution<AppPluginApplication> =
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
export default agentsGetSkill;
