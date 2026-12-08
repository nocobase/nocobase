import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  describeRoute,
  emptyResponse,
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
const { domainRouter, tags } = adminRoutes;

type AdminEnv = adminRoutes.AdminEnv;
export function createRoute(
  services: Agents,
  scoped: MiddlewareHandler<AdminEnv>,
  skillPolicy: () => SkillPolicy | undefined = () => undefined,
  usagePolicy: () => UsagePolicy | undefined = () => undefined,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { policyAllows, protectedSkill, can, skillParam, noSkill } =
    adminRoutes.adminRequestHelpers(services, skillPolicy, usagePolicy);

  return router.delete(
    '/agents/skills/:skillId',
    scoped,
    can('agents.skills', 'manage'),
    describeRoute({
      tags,
      summary: 'Delete a skill',
      operationId: 'agentsDeleteSkill',
      ...cliRoute({
        command: 'skill delete',
        args: ['skillId'],
        flags: { skillId: { name: 'skill' } },
        confirm: 'Delete this skill from the library?',
      }),
      description:
        'Needs `agents.skills` manage. A skill the application protects is refused with 403 `SKILL_PROTECTED`.',
      responses: {
        204: emptyResponse(),
        404: noSkill,
        ...apiErrorResponses,
      },
    }),
    skillParam,
    async (context) => {
      const { skillId } = context.req.valid('param');
      if (
        !(await policyAllows('canDelete', await services.skills.get(skillId)))
      )
        throw protectedSkill('deleted');
      await services.skills.remove(skillId);
      return context.body(null, 204);
    },
  );
}
/** DELETE /api/agents/skills/:skillId. */
const agentsDeleteSkill: AppApiRouteContribution<AppPluginApplication> =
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
export default agentsDeleteSkill;
