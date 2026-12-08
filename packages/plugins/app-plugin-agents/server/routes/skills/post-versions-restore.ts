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
const {
  domainRouter,
  tags,
  SkillViewSchema,
  SkillRestoreInput,
  notFoundAs,
  revisionConflict,
  caller,
} = adminRoutes;

type AdminEnv = adminRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  scoped: MiddlewareHandler<AdminEnv>,
  skillPolicy: () => SkillPolicy | undefined = () => undefined,
  usagePolicy: () => UsagePolicy | undefined = () => undefined,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { editableSkill, viewOf, versionParam } =
    adminRoutes.adminRequestHelpers(services, skillPolicy, usagePolicy);

  return router.post(
    '/agents/skills/:skillId/versions/:version/restore',
    scoped,
    editableSkill,
    describeRoute({
      tags,
      summary: 'Restore a skill version',
      operationId: 'agentsRestoreSkillVersion',
      ...cliRoute({
        command: 'skill version restore',
        args: ['skillId', 'version'],
        flags: {
          skillId: { name: 'skill' },
          expectedRevision: { name: 'revision' },
        },
        confirm: 'Make this version the current one?',
      }),
      description:
        'The version becomes current again, as a new version. Its creator (at the related level of `agents.agents` edit) or a manager of skills may. A skill the application protects is refused with 403 `SKILL_PROTECTED`.',
      responses: {
        200: dataResponse(SkillViewSchema),
        400: apiErrorResponse(
          400,
          'The version is the current one (`SKILL_VERSION_CURRENT`).',
        ),
        404: notFoundAs('The skill or version'),
        409: revisionConflict('skill'),
        ...apiErrorResponses,
      },
    }),
    versionParam,
    apiValidator('json', SkillRestoreInput),
    async (context) => {
      const { skillId, version } = context.req.valid('param');
      const restored = await services.skills.restore(
        skillId,
        version,
        caller(context).userId,
        context.req.valid('json').expectedRevision,
      );
      return context.json({ data: await viewOf(context, restored.id) });
    },
  );
}
/** POST /api/agents/skills/:skillId/versions/:version/restore. */
const agentsRestoreSkillVersion: AppApiRouteContribution<AppPluginApplication> =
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
export default agentsRestoreSkillVersion;
