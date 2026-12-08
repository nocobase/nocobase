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
const { domainRouter, tags, SkillVersionDetailSchema, notFoundAs } =
  adminRoutes;

type AdminEnv = adminRoutes.AdminEnv;
export function createRoute(
  services: Agents,
  scoped: MiddlewareHandler<AdminEnv>,
  skillPolicy: () => SkillPolicy | undefined = () => undefined,
  usagePolicy: () => UsagePolicy | undefined = () => undefined,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { can, versionParam } = adminRoutes.adminRequestHelpers(
    services,
    skillPolicy,
    usagePolicy,
  );

  return router.get(
    '/agents/skills/:skillId/versions/:version',
    scoped,
    can('agents.skills', 'read'),
    describeRoute({
      tags,
      summary: 'Get a skill version',
      operationId: 'agentsGetSkillVersion',
      ...cliRoute({
        command: 'skill version get',
        args: ['skillId', 'version'],
        flags: { skillId: { name: 'skill' } },
      }),
      description: 'Needs `agents.skills` read.',
      responses: {
        200: dataResponse(SkillVersionDetailSchema),
        404: notFoundAs('The skill or version'),
        ...apiErrorResponses,
      },
    }),
    versionParam,
    async (context) => {
      const { skillId, version } = context.req.valid('param');
      return context.json({
        data: await services.skills.version(skillId, version),
      });
    },
  );
}
/** GET /api/agents/skills/:skillId/versions/:version. */
const agentsGetSkillVersion: AppApiRouteContribution<AppPluginApplication> =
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
export default agentsGetSkillVersion;
