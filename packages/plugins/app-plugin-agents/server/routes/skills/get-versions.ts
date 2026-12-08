import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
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
type Agents = adminRoutes.Agents;
type SkillPolicy = adminRoutes.SkillPolicy;
type UsagePolicy = adminRoutes.UsagePolicy;
const { domainRouter, tags, SkillVersionSchema } = adminRoutes;

type AdminEnv = adminRoutes.AdminEnv;
export function createRoute(
  services: Agents,
  scoped: MiddlewareHandler<AdminEnv>,
  skillPolicy: () => SkillPolicy | undefined = () => undefined,
  usagePolicy: () => UsagePolicy | undefined = () => undefined,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { can, skillParam, noSkill } = adminRoutes.adminRequestHelpers(
    services,
    skillPolicy,
    usagePolicy,
  );

  return router.get(
    '/agents/skills/:skillId/versions',
    scoped,
    can('agents.skills', 'read'),
    describeRoute({
      tags,
      summary: "List a skill's versions",
      operationId: 'agentsListSkillVersions',
      ...cliRoute({
        command: 'skill version list',
        args: ['skillId'],
        flags: { skillId: { name: 'skill' } },
        columns: ['version', 'name', 'note', 'createdByName', 'createdAt'],
      }),
      description: 'Newest first. Needs `agents.skills` read.',
      responses: {
        200: listResponse(SkillVersionSchema),
        404: noSkill,
        ...apiErrorResponses,
      },
    }),
    skillParam,
    async (context) => {
      const data = await services.skills.versions(
        context.req.valid('param').skillId,
      );
      return context.json({ data, meta: { total: data.length } });
    },
  );
}
/** GET /api/agents/skills/:skillId/versions. */
const agentsListSkillVersions: AppApiRouteContribution<AppPluginApplication> =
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
export default agentsListSkillVersions;
